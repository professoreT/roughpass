# Make the placeholder vocal line for "Vocal Timing and Mouth Shapes" with Windows speech,
# plus the viseme (mouth shape) and word timings the engine reports while speaking.
# The engine reports positions for 16 kHz audio, so the WAV is written at 16 kHz to match.
# Replace the WAV with a real recording when one exists, and re-time the reference by hand.
#   powershell -File scripts/make-vocal-line.ps1 -Out dist/assets/audio
param([string]$Out = "dist/assets/audio")
Add-Type -AssemblyName System.Speech
Add-Type -ReferencedAssemblies System.Speech -TypeDefinition @"
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Speech.Synthesis;
using System.Speech.AudioFormat;
public static class VocalLine {
  public static string Make(string wav) {
    var synth = new SpeechSynthesizer();
    synth.Rate = -1;
    var log = new List<string>();
    synth.VisemeReached += (s, e) => log.Add(String.Format(CultureInfo.InvariantCulture,
      "{{\"type\":\"viseme\",\"ms\":{0},\"viseme\":{1},\"duration\":{2}}}", e.AudioPosition.TotalMilliseconds, e.Viseme, e.Duration.TotalMilliseconds));
    synth.SpeakProgress += (s, e) => log.Add(String.Format(CultureInfo.InvariantCulture,
      "{{\"type\":\"word\",\"ms\":{0},\"text\":\"{1}\"}}", e.AudioPosition.TotalMilliseconds, e.Text));
    synth.SetOutputToWaveFile(wav, new SpeechAudioFormatInfo(16000, AudioBitsPerSample.Sixteen, AudioChannel.Mono));
    var p = new PromptBuilder();
    p.AppendBreak(TimeSpan.FromMilliseconds(250));
    p.AppendText("Wait. What? No way!");
    p.AppendBreak(TimeSpan.FromMilliseconds(300));
    synth.Speak(p);
    synth.SetOutputToNull();
    return "{\"voice\":\"" + synth.Voice.Name + "\",\"events\":[" + String.Join(",", log) + "]}";
  }
}
"@
$wav = (Resolve-Path $Out).Path + "\vocal-line.wav"
$json = [VocalLine]::Make($wav)
[System.IO.File]::WriteAllText((Resolve-Path $Out).Path + "\vocal-line.json", $json)
Write-Output "wrote $wav"
