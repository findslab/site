// 학생(재학·수료) 개인정보 표시 여부.
// 사진: 재학생(Current Members)은 보이고, 수료생(Alumni)은 파일만 두고 화면에서 숨긴다.
// 이메일: 데이터(public/data/members/*.json)에만 두고 화면에는 재학·수료 모두 숨긴다.
// 다시 참가한 사람은 멤버 파일이 active 인 동안 Current Members 와 상세 페이지에서만 보인다.
export const SHOW_CURRENT_PHOTOS = true
export const SHOW_ALUMNI_PHOTOS = false
export const SHOW_STUDENT_EMAIL = false
// 학부연구생 수료 후 소속(currentPosition)은 alumni.json 에 두고 화면에는 인턴 당시 소속만 보인다.
export const SHOW_ALUMNI_POST_POSITION = false
