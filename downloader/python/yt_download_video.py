#!/usr/bin/env python3
import yt_dlp
import sys
import os
import time

def download_youtube_video(url):
    script_dir = os.path.dirname(os.path.abspath(__file__))
    output_dir = os.path.join(script_dir, '..', '..', 'cache')
    
    if not os.path.exists(output_dir):
        os.makedirs(output_dir, exist_ok=True)
    
    video_id = None
    final_path = None
    
    ydl_opts = {
        'format': 'best[ext=mp4]/best',
        'outtmpl': os.path.join(output_dir, 'ytvid_%(id)s.%(ext)s'),
        'max_filesize': 100 * 1024 * 1024,  # 100MB limit
        'quiet': True,
        'no_warnings': True,
    }
    
    try:
        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            # Extract info dulu untuk dapat ID
            info = ydl.extract_info(url, download=False)
            if info is None:
                print("ERROR: Could not extract video info", file=sys.stderr)
                sys.exit(1)
            
            video_id = info.get('id', 'unknown')
            expected_mp4 = os.path.join(output_dir, f"ytvid_{video_id}.mp4")
            
            # Download
            ydl.download([url])
            
            # Tunggu file muncul
            max_wait = 30
            waited = 0
            while waited < max_wait:
                if os.path.exists(expected_mp4):
                    file_size = os.path.getsize(expected_mp4)
                    if file_size > 50 * 1024 * 1024:  # > 50MB
                        print(f"TOOBIG:{expected_mp4}")
                    else:
                        print(expected_mp4)
                    return
                
                # Cek file lain yang mungkin
                for ext in ['mp4', 'webm', 'mkv']:
                    test_path = os.path.join(output_dir, f"ytvid_{video_id}.{ext}")
                    if os.path.exists(test_path):
                        file_size = os.path.getsize(test_path)
                        if file_size > 50 * 1024 * 1024:
                            print(f"TOOBIG:{test_path}")
                        else:
                            print(test_path)
                        return
                
                time.sleep(0.5)
                waited += 0.5
            
            # Timeout, cek apa yang ada
            files = os.listdir(output_dir)
            yt_files = [f for f in files if f.startswith(f'ytvid_{video_id}')]
            
            if yt_files:
                found = os.path.join(output_dir, yt_files[0])
                file_size = os.path.getsize(found)
                if file_size > 50 * 1024 * 1024:
                    print(f"TOOBIG:{found}")
                else:
                    print(found)
                return
            
            print(f"ERROR: Timeout waiting for file", file=sys.stderr)
            sys.exit(1)
                
    except Exception as e:
        error_str = str(e).lower()
        if 'private' in error_str or 'unavailable' in error_str:
            print("ERROR: private", file=sys.stderr)
        elif 'copyright' in error_str:
            print("ERROR: copyright", file=sys.stderr)
        else:
            print(f"ERROR: {str(e)}", file=sys.stderr)
        sys.exit(1)

if __name__ == '__main__':
    if len(sys.argv) < 2:
        print("ERROR: URL required", file=sys.stderr)
        sys.exit(1)
    
    url = sys.argv[1]
    download_youtube_video(url)