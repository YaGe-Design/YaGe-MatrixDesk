const statusEl = document.getElementById("status");
const btns = [document.getElementById("btnVid"), document.getElementById("btnImg"), document.getElementById("btnDir")];

function run(action, workingText) {
  btns.forEach((b) => (b.disabled = true));
  statusEl.style.color = "#2563eb";
  statusEl.textContent = workingText;
  chrome.runtime.sendMessage({ action }, (res) => {
    btns.forEach((b) => (b.disabled = false));
    if (res?.ok) {
      statusEl.style.color = "#15803d";
      statusEl.textContent = res.message || "已完成";
    } else {
      statusEl.style.color = "#dc2626";
      statusEl.textContent = res?.message || "操作失败";
    }
  });
}

document.getElementById("btnVid").addEventListener("click", () => run("save_video", "正在通过当前环境代理与会话无水印下载视频（约 5-15 秒）..."));
document.getElementById("btnImg").addEventListener("click", () => run("save_images", "正在提取并保存高清原图..."));
document.getElementById("btnDir").addEventListener("click", () => run("open_dir", "正在打开下载目录..."));
