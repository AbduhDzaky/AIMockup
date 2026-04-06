import React, { useState, useRef } from "react";
import {
  Upload,
  Image as ImageIcon,
  Wand2,
  Download,
  Loader2,
  X,
  Info,
} from "lucide-react";

export default function App() {
  const [prompt, setPrompt] = useState("");
  const [inputImage, setInputImage] = useState(null);
  const [inputImageMimeType, setInputImageMimeType] = useState(null);
  const [generatedImage, setGeneratedImage] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const fileInputRef = useRef(null);

  const fetchWithRetry = async (url, options, retries = 3) => {
    const delays = [1000, 2000, 4000];
    for (let i = 0; i < retries; i++) {
      try {
        const response = await fetch(url, options);
        if (!response.ok) {
          const errText = await response.text();
          throw new Error(`Error API (${response.status}): ${errText}`);
        }
        return await response.json();
      } catch (error) {
        if (i === retries - 1) throw error;
        await new Promise((resolve) => setTimeout(resolve, delays[i]));
      }
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      setInputImage(reader.result);
      setInputImageMimeType(file.type);
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveImage = () => {
    setInputImage(null);
    setInputImageMimeType(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleGenerate = async () => {
    const finalPrompt =
      prompt.trim() ||
      "A clean and modern product advertisement mockup in a studio setting with soft lighting.";

    setIsLoading(true);
    setError(null);
    setGeneratedImage(null);

    try {
      // ⚠️ MASUKKAN API KEY ANDA DI SINI
      const apiKey = "AIzaSyC2gxCD_JMqNUZxfSMXJMEI1QOKAjOOWW8";

      let finalPromptForImagen = finalPrompt;

      // --- LANGKAH 1: Analisis Gambar (Gemini) ---
      if (inputImage) {
        const visionUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;
        const base64Data = inputImage.split(",")[1];

        const visionPayload = {
          contents: [
            {
              role: "user",
              parts: [
                {
                  text: `Describe this product briefly in 1 sentence. Then add this setting: "${finalPrompt}". Respond ONLY with English text.`,
                },
                {
                  inlineData: {
                    mimeType: inputImageMimeType,
                    data: base64Data,
                  },
                },
              ],
            },
          ],
        };

        const visionResult = await fetchWithRetry(visionUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(visionPayload),
        });

        const extractedText =
          visionResult.candidates?.[0]?.content?.parts?.[0]?.text;
        if (!extractedText)
          throw new Error("Gagal menganalisis gambar produk.");
        finalPromptForImagen = extractedText;
      }

      // --- LANGKAH 2: Generate Gambar (Pollinations) ---
      const cleanPrompt = finalPromptForImagen
        .replace(/\n/g, " ")
        .substring(0, 150)
        .trim();
      const safePrompt = `Product ad, 8k, photorealistic. ${cleanPrompt}`;
      const encodedPrompt = encodeURIComponent(safePrompt);
      const freeImageUrl = `https://image.pollinations.ai/prompt/${encodedPrompt}?width=800&height=800&nologo=true&model=flux&seed=${Date.now()}`;

      console.log("Mencoba memuat URL Gambar:", freeImageUrl);

      // --- LANGKAH 3: Preloader Gambar (Mencegah Gambar Pecah) ---
      await new Promise((resolve, reject) => {
        const img = new window.Image();
        img.referrerPolicy = "no-referrer"; // Trik untuk melewati pemblokiran browser
        img.onload = () => resolve();
        img.onerror = () =>
          reject(
            new Error(
              `Terblokir. Buka link ini manual di tab baru: ${freeImageUrl}`,
            ),
          );
        img.src = freeImageUrl;
      });

      // Jika berhasil di-load oleh memori, baru kita tampilkan ke layar
      setGeneratedImage(freeImageUrl);
    } catch (err) {
      console.error("Error Detail:", err);
      setError(err.message || "Terjadi kesalahan. Silakan coba lagi.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDownload = () => {
    if (!generatedImage) return;
    const a = document.createElement("a");
    a.href = generatedImage;
    a.download = `AdMockup-${Date.now()}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div className="min-h-screen bg-gray-50 text-slate-800 font-sans">
      <header className="bg-white border-b border-gray-200 py-4 px-6 mb-8 flex items-center justify-between sticky top-0 z-10 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="bg-indigo-600 p-2 rounded-lg text-white">
            <Wand2 size={24} />
          </div>
          <div>
            <h1 className="text-xl font-bold text-gray-900 leading-tight">
              AdMockup AI
            </h1>
            <p className="text-xs text-gray-500 font-medium">
              Buat Iklan Produk Memukau
            </p>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 lg:px-8 pb-12 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
            <h2 className="text-md font-semibold text-gray-800 flex items-center gap-2 mb-4">
              <ImageIcon size={18} className="text-indigo-500" />
              1. Gambar Produk (Opsional)
            </h2>
            {!inputImage ? (
              <div
                className="border-2 border-dashed border-gray-300 rounded-xl p-8 flex flex-col items-center justify-center bg-gray-50 hover:bg-gray-100 transition-colors cursor-pointer group"
                onClick={() => fileInputRef.current?.click()}
              >
                <div className="bg-white p-3 rounded-full shadow-sm mb-3 group-hover:scale-105 transition-transform">
                  <Upload size={24} className="text-indigo-500" />
                </div>
                <p className="text-sm font-medium text-gray-700">
                  Klik untuk unggah foto
                </p>
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  accept="image/png, image/jpeg, image/webp"
                  className="hidden"
                />
              </div>
            ) : (
              <div className="relative rounded-xl overflow-hidden border border-gray-200 group bg-gray-100 h-48">
                <img
                  src={inputImage}
                  alt="Preview Produk"
                  className="w-full h-full object-contain"
                />
                <button
                  onClick={handleRemoveImage}
                  className="absolute top-2 right-2 bg-black/50 hover:bg-black text-white p-1.5 rounded-full"
                >
                  <X size={16} />
                </button>
              </div>
            )}
            <div className="mt-4 flex gap-2 text-xs text-blue-600 bg-blue-50 p-3 rounded-lg border border-blue-100">
              <Info size={16} className="shrink-0" />
              <p>
                Biarkan kosong jika Anda ingin AI membuatkan bentuk produk
                beserta iklannya secara otomatis menggunakan teks.
              </p>
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
            <h2 className="text-md font-semibold text-gray-800 mb-4 flex items-center gap-2">
              <Wand2 size={18} className="text-indigo-500" />
              2. Deskripsi Iklan & Mockup
            </h2>
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Contoh: Letakkan botol parfum di atas batu marmer hitam dengan latar belakang pantai..."
              className="w-full h-32 p-4 border border-gray-300 rounded-xl text-sm bg-gray-50 focus:bg-white focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {error && (
            <div className="p-4 bg-red-50 text-red-700 text-sm rounded-xl border border-red-200 font-medium">
              {error}
            </div>
          )}

          <button
            onClick={handleGenerate}
            disabled={isLoading}
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-4 rounded-xl transition-all shadow-md disabled:opacity-70 flex items-center justify-center gap-2"
          >
            {isLoading ? (
              <>
                <Loader2 className="animate-spin" size={20} /> Sedang Memproses
                AI...
              </>
            ) : (
              <>
                <Wand2 size={20} /> Generate Iklan
              </>
            )}
          </button>
        </div>

        <div className="lg:col-span-7 bg-white p-6 rounded-2xl border border-gray-200 shadow-sm flex flex-col h-[600px] lg:h-auto min-h-[500px]">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-md font-semibold text-gray-800">
              Hasil Render AI
            </h2>
            {generatedImage && (
              <button
                onClick={handleDownload}
                className="flex items-center gap-2 text-sm font-medium text-indigo-600 bg-indigo-50 py-1.5 px-3 rounded-lg"
              >
                <Download size={16} /> Simpan Mockup
              </button>
            )}
          </div>

          <div className="flex-grow bg-gray-100 rounded-xl flex items-center justify-center border-2 border-dashed border-gray-300 relative overflow-hidden">
            {isLoading ? (
              <div className="flex flex-col items-center text-gray-500 gap-4">
                <Loader2 size={40} className="animate-spin text-indigo-500" />
                <p className="text-sm font-medium animate-pulse text-center">
                  Menganalisis dan menyusun gambar...
                  <br />
                  <span className="text-xs font-normal opacity-70">
                    (Proses ini bisa memakan waktu hingga 15 detik)
                  </span>
                </p>
              </div>
            ) : generatedImage ? (
              <img
                src={generatedImage}
                alt="Hasil Generate Mockup"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain bg-black/5"
              />
            ) : (
              <div className="text-center p-8 max-w-sm">
                <div className="bg-white p-4 rounded-full shadow-sm w-fit mx-auto mb-4 text-gray-300">
                  <ImageIcon size={48} />
                </div>
                <h3 className="text-gray-600 font-medium mb-2">
                  Belum ada mockup
                </h3>
                <p className="text-xs text-gray-400">
                  Isi deskripsi atau unggah produk Anda lalu klik "Generate
                  Iklan" untuk melihat hasilnya.
                </p>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
