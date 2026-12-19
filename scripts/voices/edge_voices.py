import asyncio, json, sys, edge_tts
lines = json.load(open(sys.argv[1], encoding="utf-8")); out = sys.argv[2]
V = {"scammer": ("en-SG-WayneNeural", "+8%", "-2Hz"), "auntie": ("en-SG-LunaNeural", "-10%", "-4Hz")}
async def main():
    for name, text, who in lines:
        v, rate, pitch = V[who]
        await edge_tts.Communicate(text, v, rate=rate, pitch=pitch).save(f"{out}/{name[:-4]}.mp3")
        print("made", name, flush=True)
asyncio.run(main())
