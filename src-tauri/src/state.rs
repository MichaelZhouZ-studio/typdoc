use std::collections::HashMap;
use std::path::PathBuf;
use std::sync::Mutex;

#[derive(Default)]
pub struct AppState {
    /// .typz 文档绝对路径 -> 临时解压目录（解压 -> 读写 -> 重新打包）。
    pub typz_work_dirs: Mutex<HashMap<String, PathBuf>>,
}
