#!/usr/bin/env python3
"""Small JobSpy bridge used only by the unpublished public-source POC."""

import argparse
import json
import sys


def clean(value):
    if value is None:
        return ""
    text = str(value)
    return "" if text.lower() == "nan" else text


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--source", default="indeed")
    parser.add_argument("--query", required=True)
    parser.add_argument("--location", default="United States")
    parser.add_argument("--hours", type=int, default=168)
    parser.add_argument("--limit", type=int, default=25)
    args = parser.parse_args()

    try:
        from jobspy import scrape_jobs
    except Exception as exc:
        print(json.dumps({"ok": False, "error": f"jobspy import failed: {exc}", "jobs": []}))
        return 2

    try:
        kwargs = dict(
            site_name=[args.source],
            search_term=args.query,
            location=args.location,
            results_wanted=args.limit,
            hours_old=args.hours,
            country_indeed="USA",
            verbose=0,
        )
        if args.source == "google":
            kwargs["google_search_term"] = f"{args.query} jobs near {args.location} since last week"
        frame = scrape_jobs(**kwargs)
    except Exception as exc:
        print(json.dumps({"ok": False, "error": str(exc), "jobs": []}))
        return 1

    jobs = []
    if frame is not None and not frame.empty:
        frame.columns = [str(column).lower() for column in frame.columns]
        for _, row in frame.fillna("").iterrows():
            jobs.append({
                "source": f"jobspy:{args.source}",
                "sourceId": clean(row.get("id")),
                "title": clean(row.get("title")),
                "company": clean(row.get("company")),
                "location": clean(row.get("location")),
                "datePosted": clean(row.get("date_posted")),
                "description": clean(row.get("description"))[:12000],
                "sourceUrl": clean(row.get("job_url")),
                "directUrl": clean(row.get("job_url_direct")),
                "isRemote": bool(row.get("is_remote")) if row.get("is_remote") != "" else False,
            })

    print(json.dumps({"ok": True, "source": args.source, "jobs": jobs}, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
