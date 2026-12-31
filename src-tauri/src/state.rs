use std::collections::HashMap;
use std::path::PathBuf;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Mutex;

#[derive(Default)]
pub struct AppState {
    /// .typz 文档绝对路径 -> 临时解压目录（解压 -> 读写 -> 重新打包）。
    pub typz_work_dirs: Mutex<HashMap<String, PathBuf>>,
    /// 仅当应用内「保存 / 不保存 / 取消」询问完成后置 true，允许窗口真正关闭。
    pub allow_close: AtomicBool,
    /// 双击 .typz/.typ 启动时传入的文件路径（启动参数），由前端一次性取走并直达编辑页。
    pub startup_file: Mutex<Option<String>>,
    /// 单实例转发早到兜底（v0.1.6）：已有实例收到第二实例的打开请求时先写入这里，
    /// 前端在注册监听后调用 take_pending_open 取走，避免事件早于监听注册而丢失。
    pub pending_open: Mutex<Option<String>>,
}

impl AppState {
    pub fn allow_close(&self) -> bool {
        self.allow_close.load(Ordering::SeqCst)
    }

    pub fn set_allow_close(&self, value: bool) {
        self.allow_close.store(value, Ordering::SeqCst);
    }
}
