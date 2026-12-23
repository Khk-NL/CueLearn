"""用指定目录的三段原视频准备网页示例。原片和导出视频均不入库。"""
import argparse
from pathlib import Path
import subprocess
import tempfile

CLIPS = (
    ("computing", "我们已经达到算力的极限了吗", 6.3, 58.19, 21),
    ("success", "阿兰·德波顿", 29.07, 79.8, 15),
    ("oxygen", "鱼对氧气的极致利用", 44.6, 93.66, 24),
)


def prepare(source: Path) -> None:
    """按字幕对应的起止秒数截取，每个片段和封面都生成成功才替换。"""
    root = Path(__file__).resolve().parents[1] / "resources" / "samples"
    for key, prefix, start, end, poster in CLIPS:
        matches = list(source.glob(prefix + "*.mp4"))
        if len(matches) != 1:
            raise ValueError(f"需要唯一一个以 {prefix} 开头的 MP4 文件。")
        folder = root / key
        with tempfile.TemporaryDirectory(dir=folder) as scratch:
            clip = Path(scratch) / "clip.mp4"
            cover = Path(scratch) / "cover.jpg"
            subprocess.run([
                "ffmpeg", "-v", "error", "-ss", str(start), "-i", str(matches[0]), "-t", str(end - start),
                "-vf", "scale='min(960,iw)':-2", "-c:v", "libx264", "-preset", "veryfast", "-crf", "23",
                "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "96k", "-movflags", "+faststart", str(clip),
            ], check=True)
            subprocess.run([
                "ffmpeg", "-v", "error", "-ss", str(poster), "-i", str(clip),
                "-vf", "scale=480:-2", "-frames:v", "1", "-q:v", "7", str(cover),
            ], check=True)
            clip.replace(folder / clip.name)
            cover.replace(folder / cover.name)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    prepare(parser.parse_args().source)
