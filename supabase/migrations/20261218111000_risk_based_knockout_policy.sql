-- Migration: 20261218111000_risk_based_knockout_policy.sql
-- Description:
--   Chuyen danh sach Cau diem liet (is_knockout) sang mo hinh Risk-Based (36 cau song con):
--   - Go is_knockout khoi 100% cau hoi so do kich thuoc san/cau kien ("San & Cau kien") va cau cong nham diem (Q41, Q42).
--   - Gan is_knockout=true cho 36 luat song con theo 4 tru cot: Dang kiem & An toan/Giao tiep cam, Rang buoc thiet ke co khi cot loi, Ky luat Retry/Freeze/Can thiep tay, va Truat quyen thi dau (DQ) / Uu tien khu chung.

BEGIN;

UPDATE public.robocon_quiz_questions
SET is_knockout = (code IN (
  -- Pillar A: Robot Inspection, Safety & Comms Ban (11)
  'RB27-Q53', 'RB27-Q54', 'RB27-Q55', 'RB27-Q56', 'RB27-Q57',
  'RB27-Q58', 'RB27-Q59', 'RB27-Q60', 'RB27-Q77', 'RB27-Q103', 'RB27-Q104',
  -- Pillar B: Core Mechanical Design Constraints & Object Handling (11)
  'RB27-Q14', 'RB27-Q15', 'RB27-Q17', 'RB27-Q19', 'RB27-Q20',
  'RB27-Q64', 'RB27-Q72', 'RB27-Q74', 'RB27-Q76', 'RB27-Q84', 'RB27-Q85',
  -- Pillar C: Setup, Retry, Freeze & Human Touch Discipline (8)
  'RB27-Q11', 'RB27-Q12', 'RB27-Q21', 'RB27-Q22', 'RB27-Q27',
  'RB27-Q29', 'RB27-Q30', 'RB27-Q63',
  -- Pillar D: Roster, Area Projection, Shared Priority, DQ & Match Continuation (6)
  'RB27-Q31', 'RB27-Q40', 'RB27-Q48', 'RB27-Q61', 'RB27-Q62', 'RB27-Q90'
));

COMMIT;
