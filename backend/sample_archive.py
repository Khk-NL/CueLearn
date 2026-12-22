"""按需解压内置视频，并用随包的校验值验证缓存。"""

import hashlib
import os
from pathlib import Path
import shutil
import subprocess
import tempfile


def _sha256(path: Path) -> str:
    with path.open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()


def unpack_sample(directory: Path, entry: dict, filename: str, cache: Path) -> Path:
    """只为本机播放解压，校验后移入缓存；损坏或截断的包不产生可用视频。"""
    if filename != "media":
        return Path(entry["poster"])
    archive = Path(entry["archive"])
    archive = archive if archive.is_absolute() else directory / archive
    if not archive.is_file():
        raise FileNotFoundError("示例压缩视频不存在。")
    cached = cache / (entry["sha256"] + ".mp4")
    if cached.is_file():
        if _sha256(cached) == entry["sha256"]:
            return cached
        cached.unlink()

    cache.mkdir(parents=True, exist_ok=True)
    temporary = Path(tempfile.mkdtemp(prefix="cuelearn-sample-", dir=cache))
    try:
        output = temporary / "sample.mp4"
        command = [shutil.which("zstd") or "zstd", "--decompress", "--quiet", "--stdout", str(archive)]
        with output.open("wb") as stream:
            try:
                subprocess.run(command, stdout=stream, stderr=subprocess.PIPE, check=True, timeout=60)
            except FileNotFoundError:
                # Windows 自带 bsdtar 不提供原始 zstd 解码；保留原始校验，不让播放器直接读归档。
                raise OSError("请安装 libzstd / zstd 命令行工具以播放压缩示例。") from None
        with output.open("rb") as stream:
            digest = hashlib.file_digest(stream, "sha256").hexdigest()
        if digest != entry["sha256"]:
            raise ValueError("示例视频校验失败，请重新获取示例资源。")
        for _ in range(2):
            try:
                os.replace(output, cached)
                break
            except PermissionError:
                # 另一请求可能正把相同视频交给播放器；已有校验过的副本无需移动。
                if not cached.is_file() or _sha256(cached) != entry["sha256"]:
                    raise
        return cached
    finally:
        shutil.rmtree(temporary, ignore_errors=True)
