"""Entry point for the Cloudflare-triggered GitHub Actions workflow.

The legacy main.py and cron_change_time behavior stay intact. This wrapper
temporarily records the scheduled hour for PUSH_PLUS_HOUR, runs main.py, and
restores the historical cron log before the workflow commits runtime files.
"""

from datetime import datetime, timezone
import os
from pathlib import Path
import runpy
from zoneinfo import ZoneInfo


def scheduled_utc_time():
    value = os.environ.get("SCHEDULED_AT", "").strip()
    if not value:
        return datetime.now(timezone.utc)

    scheduled_at = datetime.fromisoformat(value.replace("Z", "+00:00"))
    if scheduled_at.tzinfo is None:
        scheduled_at = scheduled_at.replace(tzinfo=timezone.utc)
    return scheduled_at.astimezone(timezone.utc)


def main():
    cron_log = Path("cron_change_time")
    original_log = cron_log.read_bytes() if cron_log.exists() else None

    scheduled_at = scheduled_utc_time()
    scheduled_beijing = scheduled_at.astimezone(ZoneInfo("Asia/Shanghai"))
    temporary_log = (
        "next exec time: "
        f"UTC({scheduled_at.hour}:{scheduled_at.minute:02d}) "
        f"北京时间({scheduled_beijing.hour}:{scheduled_beijing.minute:02d})\n"
    )

    try:
        cron_log.write_text(temporary_log, encoding="utf-8")
        print(f"Cloudflare scheduled time: {scheduled_at.isoformat()}")
        runpy.run_path("main.py", run_name="__main__")
    finally:
        if original_log is None:
            cron_log.unlink(missing_ok=True)
        else:
            cron_log.write_bytes(original_log)


if __name__ == "__main__":
    main()
