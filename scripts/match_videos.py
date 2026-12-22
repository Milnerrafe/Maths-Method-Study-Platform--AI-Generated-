#!/usr/bin/env python3
"""Compatibility entry point for the curated Eddie Woo video matcher.

The explicit mapping in expand_videos.py replaces the old greedy keyword
matcher. This wrapper keeps the previous command-line interface working.
"""
from expand_videos import main


if __name__ == '__main__':
    main()
