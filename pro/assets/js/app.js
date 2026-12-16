import { renderExamView } from "./exam-builder.js";
import { renderTeacherAssignments } from "./teacher-assignments.js";
const labels={"tong-quan":"Tổng quan","hoc-lieu":"Học liệu Sinh học","tro-choi":"Thư viện trò chơi","kiem-tra":"Kiểm tra - Đánh giá","bang-xep-hang":"Bảng xếp hạng","hoc-sinh":"Học sinh","giao-vien":"Giáo viên","quan-tri":"Quản trị"};
const content=document.querySelector("#appContent");
const crumb=document.querySelector("#crumb");
const sidebar=document.querySelector("#sidebar");
const scrim=document.querySelector("#scrim");
const menuToggle=document.querySelector("#menuToggle");
document.querySelector("#year").textContent=new Date().getFullYear();

function showView(view){
  const title=labels[view]||labels["tong-quan"];
  crumb.textContent=title;
  document.querySelectorAll("[data-view]").forEach(el=>{
    if(el.classList.contains("nav-link")) el.classList.toggle("active",el.dataset.view===view);
  });
  if(view==="tong-quan"){location.hash="tong-quan";window.location.reload();return;}
  if(view==="kiem-tra"){history.replaceState(null,"","#kiem-tra");renderExamView(content);closeMenu();content.focus();return;}
  if(view==="giao-vien"){history.replaceState(null,"","#giao-vien");renderTeacherAssignments(content);closeMenu();content.focus();return;}
  const descriptions={
    "hoc-lieu":["Học liệu Sinh học 10–12","Khu vực này sẽ tập hợp bài học, chủ đề, tài liệu và tiến độ theo từng khối lớp.","Nội dung hiện có vẫn được giữ nguyên trong kho học liệu cũ."],
    "tro-choi":["Thư viện trò chơi","Các trò chơi đã có vẫn chạy ở phiên bản hiện tại. Giai đoạn tiếp theo sẽ đưa từng trò chơi vào module độc lập.","Bạn có thể mở kho trò chơi đang hoạt động ngay bên dưới."],
    "kiem-tra":["Kiểm tra - Đánh giá","Khu vực tạo đề, giao bài, thời gian làm bài và chấm điểm sẽ được triển khai ở giai đoạn ngân hàng câu hỏi.","Chưa có bài kiểm tra trực tuyến tập trung ở phiên bản PRO khung."],
    "bang-xep-hang":["Bảng xếp hạng","Bảng xếp hạng toàn trường cần dữ liệu điểm tập trung và quy tắc bảo vệ dữ liệu học sinh.","Chưa kết nối cơ sở dữ liệu; không hiển thị số liệu giả."],
    "hoc-sinh":["Không gian học sinh","Hồ sơ, lịch sử học tập, huy hiệu và tiến độ cá nhân sẽ được kết nối sau khi hoàn thiện xác thực.","Không nhập mật khẩu hoặc thông tin cá nhân trong bản xem thử này."],
    "giao-vien":["Không gian giáo viên","Soạn và quản lý các bản nháp bài kiểm tra trên thiết bị này.","Chưa có tài khoản giáo viên, lớp học trực tuyến hoặc giao bài qua mạng."],
    "quan-tri":["Trung tâm quản trị","Quản lý người dùng, nội dung, ngân hàng câu hỏi, phân quyền và thống kê sẽ cần backend cùng quy tắc bảo mật.","Trang admin hiện tại chỉ sử dụng dữ liệu cục bộ, không phải quản trị tập trung."]
  };
  const [heading,desc,note]=descriptions[view]||descriptions["hoc-lieu"];
  content.innerHTML=`<div class="welcome-row"><div><p class="eyebrow">HỌC VUI SINH HỌC PRO</p><h1>${heading}</h1><p class="subheading">${desc}</p></div><div class="welcome-art" aria-hidden="true">🧬</div></div><div class="notice"><span>ⓘ</span><div><strong>Trạng thái phát triển:</strong> ${note}</div></div><div class="panel"><p class="eyebrow">ĐANG TRONG LỘ TRÌNH</p><h2>${heading}</h2><p style="font-size:12px;line-height:1.8;color:#71837b">${desc}</p><a class="quick-card green" style="display:inline-flex;margin-top:12px" href="../index.html"><span class="quick-icon">🎮</span><span><b>Mở kho học liệu và trò chơi hiện tại</b><small>Trở lại phiên bản đang hoạt động</small></span><i>↗</i></a></div><footer>© ${new Date().getFullYear()} Học Vui Sinh Học PRO • Bản thử nghiệm 0.2</footer>`;
  history.replaceState(null,"",`#${view}`);
  closeMenu();
  content.focus();
}
function closeMenu(){sidebar.classList.remove("open");scrim.style.display="none";menuToggle.setAttribute("aria-expanded","false");}
document.querySelectorAll("[data-view]").forEach(el=>el.addEventListener("click",e=>{e.preventDefault();showView(el.dataset.view);}));
document.querySelectorAll("[data-grade]").forEach(el=>el.addEventListener("click",()=>showView("hoc-lieu")));
menuToggle.addEventListener("click",()=>{const open=sidebar.classList.toggle("open");scrim.style.display=open?"block":"none";menuToggle.setAttribute("aria-expanded",String(open));});
scrim.addEventListener("click",closeMenu);
const initial=location.hash.slice(1);
// Trang tổng quan đã được render sẵn trong HTML; không gọi showView() ở lần tải đầu
// để tránh vòng lặp reload khi URL đang có hash #tong-quan.
if(initial&&labels[initial]&&initial!=="tong-quan") showView(initial);
