#!/usr/bin/env python3
import yt_dlp
import sys
import os
import re

def normalize_instagram_url(url):
    url = re.sub(r'\?.*$', '', url)
    url = url.replace('/reel/', '/p/')
    url = url.replace('/reels/', '/p/')
    url = url.replace('/tv/', '/p/')
    return url

def download_instagram(url):
    script_dir = os.path.dirname(os.path.abspath(__file__))
    output_dir = os.path.join(script_dir, '..', '..', 'cache')
    
    if not os.path.exists(output_dir):
        os.makedirs(output_dir, exist_ok=True)
    
    url = normalize_instagram_url(url)
    
    if '/stories/' in url or '/highlights/' in url:
        print("ERROR: story", file=sys.stderr)
        sys.exit(1)
    
    ydl_opts = {
        'format': 'best',
        'outtmpl': os.path.join(output_dir, 'ig_%(id)s.%(ext)s'),
        'max_filesize': 100 * 1024 * 1024,
        'quiet': False,
        'no_warnings': False,
        'http_headers': {
            'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 14_0 like Mac OS X) AppleWebKit/605.1.15',
        },
        'retries': 3,
        'extractor_args': {
            'instagram': {
                'include_story_following': False,
            }
        }
    }
    
    # Cek cookies
    cookies_file = os.path.join(script_dir, 'instagram_cookies.txt')
    if os.path.exists(cookies_file):
        ydl_opts['cookies'] = cookies_file
    
    try:
        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            info = ydl.extract_info(url, download=True)
            if info is None:
                raise Exception("Could not extract info")
            
            entries = info.get('entries', [info])
            target = entries[0] if entries else info
            video_id = target.get('id', 'unknown')
            
            possible_files = [
                os.path.join(output_dir, f"ig_{video_id}.mp4"),
                os.path.join(output_dir, f"ig_{video_id}.jpg"),
                os.path.join(output_dir, f"ig_{video_id}.png"),
            ]
            
            for f in possible_files:
                if os.path.exists(f):
                    size = os.path.getsize(f)
                    print(f"TOOBIG:{f}" if size > 50*1024*1024 else f)
                    return
            
            # Cari file mirip
            files = os.listdir(output_dir)
            for f in files:
                if f.startswith('ig_') and video_id in f:
                    full = os.path.join(output_dir, f)
                    size = os.path.getsize(full)
                    print(f"TOOBIG:{full}" if size > 50*1024*1024 else full)
                    return
            
            raise Exception("File not found")
                
    except Exception as e:
        error_str = str(e).lower()
        
        # Deteksi error private/login
        if any(keyword in error_str for keyword in ['private', 'login', '403', 'unauthorized', 'forbidden']):
            print("ERROR: private", file=sys.stderr)
        elif '404' in error_str or 'not found' in error_str:
            print("ERROR: not found", file=sys.stderr)
        elif 'story' in error_str or 'highlight' in error_str:
            print("ERROR: story", file=sys.stderr)
        else:
            print(f"ERROR: {e}", file=sys.stderr)
        sys.exit(1)

if __name__ == '__main__':
    if len(sys.argv) < 2:
        print("ERROR: URL required", file=sys.stderr)
        sys.exit(1)
    
    url = sys.argv[1]
    download_instagram(url)