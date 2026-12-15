-- Migration: 20261215184000_team_voting_and_diligence.sql
-- Description:
--   1. Hệ thống Bầu chọn thành viên ra sân thi đấu (1 thành viên bầu 1 người, cho phép tự bầu cho bản thân,
--      bầu kín, lấy Top N mặc định 8 người cao phiếu nhất).
--   2. Bảng xếp hạng Thành viên chuyên cần nhất tách riêng, tự động tính từ dữ liệu điểm danh & tiền phạt
--      trong khoảng ngày Admin chọn (phục vụ vinh danh & đối chiếu quỹ đội).

BEGIN;

-- ==========================================================
-- 1. BẢNG DỮ LIỆU & PHÂN QUYỀN (BẦU KÍN - SECRET BALLOT)
-- ==========================================================

CREATE TABLE IF NOT EXISTS public.team_vote_rounds (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  top_n int NOT NULL DEFAULT 8 CHECK (top_n BETWEEN 1 AND 30),
  allow_self_vote boolean NOT NULL DEFAULT true,
  is_open boolean NOT NULL DEFAULT true,
  is_published boolean NOT NULL DEFAULT false,
  opens_at timestamptz NOT NULL DEFAULT now(),
  closes_at timestamptz NOT NULL,
  diligence_from date DEFAULT NULL,
  diligence_to date DEFAULT NULL,
  created_by text NOT NULL DEFAULT 'Admin',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.team_votes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  round_id uuid NOT NULL REFERENCES public.team_vote_rounds(id) ON DELETE CASCADE,
  voter_mssv text NOT NULL,
  candidate_mssv text NOT NULL,
  note text NOT NULL DEFAULT '',
  voted_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (round_id, voter_mssv)
);

CREATE INDEX IF NOT EXISTS idx_team_votes_round_candidate ON public.team_votes(round_id, candidate_mssv);
CREATE INDEX IF NOT EXISTS idx_team_votes_round_voter ON public.team_votes(round_id, voter_mssv);

ALTER TABLE public.team_vote_rounds ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_votes ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.team_vote_rounds FROM public, anon;
REVOKE ALL ON TABLE public.team_votes FROM public, anon;
GRANT SELECT ON TABLE public.team_vote_rounds TO authenticated;
GRANT SELECT ON TABLE public.team_votes TO authenticated;
GRANT ALL ON TABLE public.team_vote_rounds TO service_role;
GRANT ALL ON TABLE public.team_votes TO service_role;

DROP POLICY IF EXISTS team_vote_rounds_select ON public.team_vote_rounds;
CREATE POLICY team_vote_rounds_select
  ON public.team_vote_rounds
  FOR SELECT
  TO authenticated
  USING (is_open = true OR is_published = true OR public.is_admin());

DROP POLICY IF EXISTS team_vote_rounds_admin_all ON public.team_vote_rounds;
CREATE POLICY team_vote_rounds_admin_all
  ON public.team_vote_rounds
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS team_votes_secret_select ON public.team_votes;
CREATE POLICY team_votes_secret_select
  ON public.team_votes
  FOR SELECT
  TO authenticated
  USING (
    public.is_admin()
    OR voter_mssv = (SELECT p.mssv FROM public.profiles p WHERE p.user_id = auth.uid() LIMIT 1)
  );

-- ==========================================================
-- 2. HÀM TÍNH BẢNG XẾP HẠNG THÀNH VIÊN CHUYÊN CẦN NHẤT
-- ==========================================================

CREATE OR REPLACE FUNCTION public._calc_diligence_ranking(
  p_from date DEFAULT NULL,
  p_to date DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions, pg_temp
AS $$
DECLARE
  v_to date := coalesce(p_to, (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date);
  v_from date := coalesce(p_from, v_to - 30);
  v_result jsonb := '[]'::jsonb;
BEGIN
  IF v_from > v_to THEN
    v_from := v_to;
  END IF;

  WITH target_sessions AS (
    SELECT s.id
    FROM public.sessions s
    WHERE (coalesce(s.shift_start_at, s.started_at) AT TIME ZONE 'Asia/Ho_Chi_Minh')::date BETWEEN v_from AND v_to
  ),
  agg AS (
    SELECT
      st.mssv,
      st.name,
      count(a.id)::int AS records_count,
      count(*) FILTER (WHERE a.status = 'có mặt')::int AS present_count,
      count(*) FILTER (WHERE a.status = 'đi muộn')::int AS late_count,
      count(*) FILTER (WHERE a.status IN ('có mặt', 'đi muộn'))::int AS attended_count,
      count(*) FILTER (WHERE a.status = 'vắng có phép')::int AS excused_count,
      count(*) FILTER (WHERE a.status = 'vắng không phép')::int AS unexcused_count,
      coalesce(sum(coalesce(a.total_fine_vnd, 0)), 0)::bigint AS total_fine_vnd,
      coalesce(sum(coalesce(a.late_minutes, 0)), 0)::int AS total_late_minutes
    FROM public.students st
    LEFT JOIN public.attendance a
      ON a.mssv = st.mssv
     AND a.session_id IN (SELECT id FROM target_sessions)
    WHERE coalesce(st.is_active, true) = true
    GROUP BY st.mssv, st.name
  ),
  ranked AS (
    SELECT
      *,
      row_number() OVER (
        ORDER BY
          total_fine_vnd ASC,
          unexcused_count ASC,
          present_count DESC,
          attended_count DESC,
          total_late_minutes ASC,
          name ASC
      )::int AS rank
    FROM agg
  )
  SELECT coalesce(
    jsonb_agg(
      jsonb_build_object(
        'rank', r.rank,
        'mssv', r.mssv,
        'name', r.name,
        'records_count', r.records_count,
        'present_count', r.present_count,
        'late_count', r.late_count,
        'attended_count', r.attended_count,
        'excused_count', r.excused_count,
        'unexcused_count', r.unexcused_count,
        'total_fine_vnd', r.total_fine_vnd,
        'total_late_minutes', r.total_late_minutes,
        'is_most_diligent', (r.rank = 1)
      )
      ORDER BY r.rank ASC
    ),
    '[]'::jsonb
  )
  INTO v_result
  FROM ranked r;

  RETURN v_result;
END;
$$;

REVOKE ALL ON FUNCTION public._calc_diligence_ranking(date, date) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public._calc_diligence_ranking(date, date) TO service_role;

-- ==========================================================
-- 3. RPC CHO SINH VIÊN: XEM ĐỢT BẦU CHỌN & BỎ PHIẾU (1 NGƯỜI = 1 PHIẾU)
-- ==========================================================

CREATE OR REPLACE FUNCTION public.get_student_voting_overview()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_mssv text;
  v_eligible_count int := 0;
  v_candidates jsonb := '[]'::jsonb;
  v_rounds jsonb := '[]'::jsonb;
  v_r record;
  v_my_vote jsonb;
  v_voted_count int;
  v_leaderboard jsonb;
  v_diligence jsonb;
  v_cutoff_votes int;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Bạn chưa đăng nhập.');
  END IF;

  SELECT p.mssv INTO v_mssv FROM public.profiles p WHERE p.user_id = v_uid;
  IF v_mssv IS NULL OR btrim(v_mssv) = '' THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Tài khoản chưa liên kết MSSV.');
  END IF;

  SELECT count(*)::int INTO v_eligible_count
  FROM public.students s
  WHERE coalesce(s.is_active, true) = true;

  SELECT coalesce(
    jsonb_agg(jsonb_build_object('mssv', s.mssv, 'name', s.name) ORDER BY s.name ASC),
    '[]'::jsonb
  )
  INTO v_candidates
  FROM public.students s
  WHERE coalesce(s.is_active, true) = true;

  FOR v_r IN
    SELECT *
    FROM public.team_vote_rounds
    WHERE is_open = true OR is_published = true
    ORDER BY (is_open AND now() BETWEEN opens_at AND closes_at) DESC, created_at DESC
    LIMIT 10
  LOOP
    SELECT jsonb_build_object(
      'candidate_mssv', v.candidate_mssv,
      'candidate_name', coalesce((SELECT s.name FROM public.students s WHERE s.mssv = v.candidate_mssv LIMIT 1), v.candidate_mssv),
      'note', v.note,
      'voted_at', v.voted_at,
      'updated_at', v.updated_at
    )
    INTO v_my_vote
    FROM public.team_votes v
    WHERE v.round_id = v_r.id AND v.voter_mssv = v_mssv;

    SELECT count(*)::int INTO v_voted_count
    FROM public.team_votes v
    WHERE v.round_id = v_r.id;

    v_leaderboard := NULL;
    v_diligence := NULL;

    IF v_r.is_published THEN
      WITH counts AS (
        SELECT
          s.mssv,
          s.name,
          count(v.id)::int AS vote_count
        FROM public.students s
        LEFT JOIN public.team_votes v
          ON v.round_id = v_r.id AND v.candidate_mssv = s.mssv
        WHERE coalesce(s.is_active, true) = true
        GROUP BY s.mssv, s.name
      ),
      ranked AS (
        SELECT
          *,
          row_number() OVER (ORDER BY vote_count DESC, name ASC)::int AS rank
        FROM counts
      ),
      cutoff AS (
        SELECT vote_count AS cut_val FROM ranked WHERE rank = v_r.top_n LIMIT 1
      )
      SELECT coalesce(
        jsonb_agg(
          jsonb_build_object(
            'rank', rk.rank,
            'mssv', rk.mssv,
            'name', rk.name,
            'vote_count', rk.vote_count,
            'is_top_n', (rk.rank <= v_r.top_n AND rk.vote_count > 0),
            'is_tie_at_cutoff', (
              (SELECT cut_val FROM cutoff) IS NOT NULL
              AND (SELECT cut_val FROM cutoff) > 0
              AND rk.vote_count = (SELECT cut_val FROM cutoff)
              AND (SELECT count(*) FROM ranked WHERE vote_count = (SELECT cut_val FROM cutoff) AND rank > v_r.top_n) > 0
            )
          )
          ORDER BY rk.rank ASC
        ),
        '[]'::jsonb
      )
      INTO v_leaderboard
      FROM ranked rk
      WHERE rk.vote_count > 0 OR rk.rank <= v_r.top_n;

      v_diligence := public._calc_diligence_ranking(v_r.diligence_from, v_r.diligence_to);
    END IF;

    v_rounds := v_rounds || jsonb_build_array(
      jsonb_build_object(
        'id', v_r.id,
        'title', v_r.title,
        'description', v_r.description,
        'top_n', v_r.top_n,
        'allow_self_vote', v_r.allow_self_vote,
        'is_open', v_r.is_open,
        'is_accepting_votes', (v_r.is_open AND now() BETWEEN v_r.opens_at AND v_r.closes_at),
        'is_published', v_r.is_published,
        'opens_at', v_r.opens_at,
        'closes_at', v_r.closes_at,
        'diligence_from', v_r.diligence_from,
        'diligence_to', v_r.diligence_to,
        'voted_count', v_voted_count,
        'eligible_count', v_eligible_count,
        'my_vote', v_my_vote,
        'leaderboard', v_leaderboard,
        'diligence', v_diligence
      )
    );
  END LOOP;

  RETURN jsonb_build_object(
    'ok', true,
    'mssv', v_mssv,
    'candidates', v_candidates,
    'rounds', v_rounds,
    'server_now', now()
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.student_cast_team_vote(
  p_round_id uuid,
  p_candidate_mssv text,
  p_note text DEFAULT ''
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_mssv text;
  v_cand_mssv text := btrim(coalesce(p_candidate_mssv, ''));
  v_cand_name text;
  v_note text := left(btrim(coalesce(p_note, '')), 200);
  v_round public.team_vote_rounds%rowtype;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Bạn chưa đăng nhập.');
  END IF;

  SELECT p.mssv INTO v_mssv FROM public.profiles p WHERE p.user_id = v_uid;
  IF v_mssv IS NULL OR btrim(v_mssv) = '' THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Tài khoản chưa liên kết MSSV.');
  END IF;

  SELECT * INTO v_round FROM public.team_vote_rounds WHERE id = p_round_id;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Không tìm thấy đợt bầu chọn.');
  END IF;

  IF NOT v_round.is_open OR now() < v_round.opens_at OR now() > v_round.closes_at THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Đợt bầu chọn này đã đóng hoặc hết thời gian bỏ phiếu.');
  END IF;

  IF v_cand_mssv = '' THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Vui lòng chọn 1 thành viên để bầu.');
  END IF;

  IF NOT v_round.allow_self_vote AND v_cand_mssv = v_mssv THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Đợt này không cho phép tự bầu cho bản thân.');
  END IF;

  SELECT s.name INTO v_cand_name
  FROM public.students s
  WHERE s.mssv = v_cand_mssv AND coalesce(s.is_active, true) = true
  LIMIT 1;

  IF v_cand_name IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Thành viên được chọn không nằm trong danh sách hoạt động.');
  END IF;

  INSERT INTO public.team_votes (round_id, voter_mssv, candidate_mssv, note, voted_at, updated_at)
  VALUES (p_round_id, v_mssv, v_cand_mssv, v_note, now(), now())
  ON CONFLICT (round_id, voter_mssv) DO UPDATE SET
    candidate_mssv = excluded.candidate_mssv,
    note = excluded.note,
    updated_at = now();

  RETURN jsonb_build_object(
    'ok', true,
    'candidate_mssv', v_cand_mssv,
    'candidate_name', v_cand_name,
    'message', format('Đã ghi nhận phiếu bầu của bạn cho %s (%s).', v_cand_name, v_cand_mssv)
  );
END;
$$;

-- ==========================================================
-- 4. RPC CHO ADMIN: MỞ ĐỢT, XEM KẾT QUẢ TOP 8, CHUYÊN CẦN & CÔNG BỐ
-- ==========================================================

CREATE OR REPLACE FUNCTION public.admin_create_vote_round(
  p_title text,
  p_description text DEFAULT '',
  p_top_n int DEFAULT 8,
  p_hours_open int DEFAULT 24,
  p_allow_self_vote boolean DEFAULT true,
  p_diligence_from date DEFAULT NULL,
  p_diligence_to date DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_admin_name text := 'Admin';
  v_title text := btrim(coalesce(p_title, ''));
  v_desc text := btrim(coalesce(p_description, ''));
  v_top_n int := greatest(1, least(30, coalesce(p_top_n, 8)));
  v_hours int := greatest(1, least(720, coalesce(p_hours_open, 24)));
  v_to date := coalesce(p_diligence_to, (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date);
  v_from date := coalesce(p_diligence_from, v_to - 30);
  v_row public.team_vote_rounds%rowtype;
BEGIN
  IF v_uid IS NULL OR NOT public.is_admin() THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Chỉ Admin mới có quyền mở đợt bầu chọn.');
  END IF;

  IF v_title = '' THEN
    v_title := 'Bầu chọn Top ' || v_top_n || ' ra sân thi đấu (' ||
               to_char(now() AT TIME ZONE 'Asia/Ho_Chi_Minh', 'DD/MM/YYYY') || ')';
  END IF;

  SELECT coalesce(nullif(btrim(p.full_name), ''), p.mssv, 'Admin')
    INTO v_admin_name
  FROM public.profiles p WHERE p.user_id = v_uid;

  INSERT INTO public.team_vote_rounds (
    title, description, top_n, allow_self_vote, is_open, is_published,
    opens_at, closes_at, diligence_from, diligence_to, created_by
  )
  VALUES (
    v_title, v_desc, v_top_n, coalesce(p_allow_self_vote, true), true, false,
    now(), now() + make_interval(hours => v_hours), v_from, v_to, v_admin_name
  )
  RETURNING * INTO v_row;

  RETURN jsonb_build_object('ok', true, 'round', to_jsonb(v_row));
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_update_vote_round_state(
  p_round_id uuid,
  p_is_open boolean DEFAULT NULL,
  p_is_published boolean DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions, pg_temp
AS $$
DECLARE
  v_row public.team_vote_rounds%rowtype;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_admin() THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Chỉ Admin mới có quyền cập nhật trạng thái đợt bầu chọn.');
  END IF;

  UPDATE public.team_vote_rounds
  SET
    is_open = coalesce(p_is_open, is_open),
    is_published = coalesce(p_is_published, is_published)
  WHERE id = p_round_id
  RETURNING * INTO v_row;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Không tìm thấy đợt bầu chọn.');
  END IF;

  RETURN jsonb_build_object('ok', true, 'round', to_jsonb(v_row));
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_delete_vote_round(p_round_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions, pg_temp
AS $$
DECLARE
  v_title text;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_admin() THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Chỉ Admin mới có quyền xóa đợt bầu chọn.');
  END IF;

  DELETE FROM public.team_vote_rounds
  WHERE id = p_round_id
  RETURNING title INTO v_title;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Không tìm thấy đợt bầu chọn.');
  END IF;

  RETURN jsonb_build_object('ok', true, 'deleted_title', v_title);
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_get_voting_dashboard(
  p_round_id uuid DEFAULT NULL,
  p_diligence_from date DEFAULT NULL,
  p_diligence_to date DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions, pg_temp
AS $$
DECLARE
  v_selected_id uuid := p_round_id;
  v_selected public.team_vote_rounds%rowtype;
  v_rounds jsonb := '[]'::jsonb;
  v_leaderboard jsonb := '[]'::jsonb;
  v_voters jsonb := '[]'::jsonb;
  v_diligence jsonb := '[]'::jsonb;
  v_from date;
  v_to date;
  v_total_fund bigint := 0;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_admin() THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Chỉ Admin mới có quyền xem bảng điều khiển bầu chọn.');
  END IF;

  SELECT coalesce(
    jsonb_agg(
      (to_jsonb(r) || jsonb_build_object('vote_count', r.vote_count))
      ORDER BY r.created_at DESC
    ),
    '[]'::jsonb
  )
  INTO v_rounds
  FROM (
    SELECT
      rd.*,
      (SELECT count(*)::int FROM public.team_votes tv WHERE tv.round_id = rd.id) AS vote_count
    FROM public.team_vote_rounds rd
    ORDER BY rd.created_at DESC
    LIMIT 30
  ) r;

  IF v_selected_id IS NULL THEN
    SELECT id INTO v_selected_id
    FROM public.team_vote_rounds
    ORDER BY (is_open AND now() BETWEEN opens_at AND closes_at) DESC, created_at DESC
    LIMIT 1;
  END IF;

  IF v_selected_id IS NOT NULL THEN
    SELECT * INTO v_selected FROM public.team_vote_rounds WHERE id = v_selected_id;
  END IF;

  v_to := coalesce(p_diligence_to, v_selected.diligence_to, (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date);
  v_from := coalesce(p_diligence_from, v_selected.diligence_from, v_to - 30);

  v_diligence := public._calc_diligence_ranking(v_from, v_to);

  SELECT coalesce(sum((elem->>'total_fine_vnd')::bigint), 0)
  INTO v_total_fund
  FROM jsonb_array_elements(v_diligence) AS elem;

  IF v_selected.id IS NOT NULL THEN
    WITH counts AS (
      SELECT
        s.mssv,
        s.name,
        count(v.id)::int AS vote_count
      FROM public.students s
      LEFT JOIN public.team_votes v
        ON v.round_id = v_selected.id AND v.candidate_mssv = s.mssv
      WHERE coalesce(s.is_active, true) = true
      GROUP BY s.mssv, s.name
    ),
    ranked AS (
      SELECT
        *,
        row_number() OVER (ORDER BY vote_count DESC, name ASC)::int AS rank
      FROM counts
    ),
    cutoff AS (
      SELECT vote_count AS cut_val FROM ranked WHERE rank = v_selected.top_n LIMIT 1
    )
    SELECT coalesce(
      jsonb_agg(
        jsonb_build_object(
          'rank', rk.rank,
          'mssv', rk.mssv,
          'name', rk.name,
          'vote_count', rk.vote_count,
          'is_top_n', (rk.rank <= v_selected.top_n AND rk.vote_count > 0),
          'is_tie_at_cutoff', (
            (SELECT cut_val FROM cutoff) IS NOT NULL
            AND (SELECT cut_val FROM cutoff) > 0
            AND rk.vote_count = (SELECT cut_val FROM cutoff)
            AND (SELECT count(*) FROM ranked WHERE vote_count = (SELECT cut_val FROM cutoff) AND rank > v_selected.top_n) > 0
          )
        )
        ORDER BY rk.rank ASC
      ),
      '[]'::jsonb
    )
    INTO v_leaderboard
    FROM ranked rk;

    SELECT coalesce(
      jsonb_agg(
        jsonb_build_object(
          'mssv', s.mssv,
          'name', s.name,
          'has_voted', (v.id IS NOT NULL),
          'candidate_mssv', v.candidate_mssv,
          'candidate_name', cand.name,
          'note', coalesce(v.note, ''),
          'voted_at', coalesce(v.updated_at, v.voted_at)
        )
        ORDER BY (v.id IS NOT NULL) DESC, s.name ASC
      ),
      '[]'::jsonb
    )
    INTO v_voters
    FROM public.students s
    LEFT JOIN public.team_votes v
      ON v.round_id = v_selected.id AND v.voter_mssv = s.mssv
    LEFT JOIN public.students cand
      ON cand.mssv = v.candidate_mssv
    WHERE coalesce(s.is_active, true) = true;
  END IF;

  RETURN jsonb_build_object(
    'ok', true,
    'selected_round_id', v_selected.id,
    'selected_round', CASE WHEN v_selected.id IS NOT NULL THEN to_jsonb(v_selected) ELSE NULL END,
    'rounds', v_rounds,
    'leaderboard', v_leaderboard,
    'voters', v_voters,
    'diligence', v_diligence,
    'diligence_from', v_from,
    'diligence_to', v_to,
    'total_fund_vnd', v_total_fund,
    'server_now', now()
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_student_voting_overview() TO authenticated;
GRANT EXECUTE ON FUNCTION public.student_cast_team_vote(uuid, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_create_vote_round(text, text, int, int, boolean, date, date) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_update_vote_round_state(uuid, boolean, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_delete_vote_round(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_get_voting_dashboard(uuid, date, date) TO authenticated;

COMMIT;
