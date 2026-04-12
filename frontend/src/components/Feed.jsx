import { useState, useEffect } from "react";
import styles from "../style/styles.json";
import { applyTheme } from "../utils/themeHelper";
import api from "../api/axios";
import { 
  Heart, MessageCircle, Plus, 
  Sparkles, Globe, ArrowUpRight 
} from "lucide-react";

export default function Feed() {
  const [news, setNews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [lang, setLang] = useState("en"); // 🔥 language toggle

  const [is_dark, set_is_dark] = useState(() => {
    return localStorage.getItem("theme") === "dark" || 
    (!("theme" in localStorage) && window.matchMedia("(prefers-color-scheme: dark)").matches);
  });

  const colors = is_dark ? styles.themes.dark : styles.themes.light;

  // 🔥 Translation Function
  const translateText = async (text) => {
    if (!text) return "";

    try {
      const { data } = await api.post("/translate", {
        q: text,
        source: "en",
        target: "hi",
        format: "text"
      });

      return data.translatedText || text;
    } catch (err) {
      console.error("Translation Error:", err);
      return text; // fallback
    }
  };

  useEffect(() => {
    const fetchNews = async () => {
      try {
        setLoading(true);

        const API_KEY = "0ad230dd7b594cb380e800d2bdf1d2c3"; 
        const url = `https://newsapi.org/v2/top-headlines?category=health&language=en&apiKey=${API_KEY}`;

        const response = await fetch(url);
        const data = await response.json();

        if (data.articles) {

          // 🔥 Translate all articles
          const translatedArticles = await Promise.all(
            data.articles.slice(0, 10).map(async (article) => {
              const title_hi = await translateText(article.title);
              const desc_hi = await translateText(article.description);

              return {
                ...article,
                title_hi,
                desc_hi
              };
            })
          );

          setNews(translatedArticles);
        }

      } catch (error) {
        console.error("News Error:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchNews();
  }, []);

  useEffect(() => {
    applyTheme(colors);
    document.body.style.backgroundColor = colors.background.main;
  }, [colors]);

  return (
    <div className="pt-28 min-h-screen bg-[var(--background-primary)] text-[var(--text-main)] px-6 pb-12 overflow-x-hidden">

      <div className="max-w-7xl mx-auto flex flex-col gap-12">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 px-2">
          <div>
            <h1 className="text-5xl font-black flex items-center gap-4 tracking-tighter" style={{ color: colors.text.main }}>
              Medical News 
              <Globe size={40} className="animate-spin-slow" style={{ color: colors.accent }} />
            </h1>
            <p className="text-xl font-bold opacity-50 mt-2" style={{ color: colors.text.muted }}>
              Global healthcare breakthroughs delivered to your feed.
            </p>
          </div>

          {/* 🔥 Language Toggle */}
          <div className="flex gap-3">
            <button
              onClick={() => setLang("en")}
              className={`px-5 py-2 rounded-full font-bold ${lang === "en" ? "bg-black text-white" : "opacity-50"}`}
            >
              EN
            </button>
            <button
              onClick={() => setLang("hi")}
              className={`px-5 py-2 rounded-full font-bold ${lang === "hi" ? "bg-black text-white" : "opacity-50"}`}
            >
              हिंदी
            </button>
          </div>

          {/* <button className="flex items-center gap-3 px-8 py-4 rounded-full text-white font-black text-lg shadow-2xl transition-all hover:scale-105 active:scale-95" 
                  style={{ backgroundColor: colors.accent }}>
            <Plus size={24} /> Create Update
          </button> */}
        </div>

        {/* News Grid */}
        {loading ? (
          <div className="h-[60vh] flex items-center justify-center text-3xl font-black animate-pulse" style={{ color: colors.text.muted }}>
            Loading news...
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
            {news.map((article, index) => (
              <div key={index} 
                   className="group rounded-[50px] border p-8 shadow-2xl flex flex-col gap-6 transition-all hover:-translate-y-3"
                   style={{ 
                     backgroundColor: colors.background.island, 
                     borderColor: colors.border,
                     minHeight: '550px'
                   }}>
                
                {/* Image */}
                <div className="w-full h-72 rounded-[40px] overflow-hidden bg-black/5 relative">
                  {article.urlToImage ? (
                    <img src={article.urlToImage} alt="news" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center opacity-10">
                      <Sparkles size={80} />
                    </div>
                  )}
                </div>

                {/* Content */}
                <div className="flex flex-col gap-4 flex-1">
                  <h3 className="text-2xl font-black leading-tight" style={{ color: colors.text.main }}>
                    {lang === "hi" ? article.title_hi : article.title}
                  </h3>

                  <p className="text-lg opacity-60 line-clamp-3" style={{ color: colors.text.muted }}>
                    {lang === "hi" 
                      ? (article.desc_hi || "विस्तृत स्वास्थ्य समाचार पढ़ें।")
                      : (article.description || "Read more about this healthcare update.")
                    }
                  </p>
                </div>

                {/* Footer */}
                <div className="flex items-center justify-between pt-6 border-t" style={{ borderColor: `${colors.border}40` }}>
                  <div className="flex gap-6">
                    <button className="flex items-center gap-2 text-sm">
                      <Heart size={20} /> 2.8k
                    </button>
                    <button className="flex items-center gap-2 text-sm">
                      <MessageCircle size={20} /> 142
                    </button>
                  </div>

                  <a href={article.url} target="_blank" rel="noreferrer"
                     className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold"
                     style={{ color: colors.accent }}>
                    Read <ArrowUpRight size={16} />
                  </a>
                </div>

              </div>
            ))}
          </div>
        )}

        <div className="text-center py-20">
          <p className="opacity-30" style={{ color: colors.text.muted }}>
            You're connected to the world's health network ✨
          </p>
        </div>
      </div>
    </div>
  );
}