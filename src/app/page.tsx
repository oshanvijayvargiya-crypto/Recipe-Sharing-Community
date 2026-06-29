"use client";

import React, { useState, useEffect, useCallback } from "react";
import AuthModal from "@/components/AuthModal";
import AddRecipeModal from "@/components/AddRecipeModal";
import { createClient } from "@/lib/supabase/client";

interface Recipe {
  id: string;
  title: string;
  description: string;
  author: string;
  authorAvatar: string;
  image: string;
  prepTime: string;
  servings: number;
  rating: number;
  likes: number;
  tags: string[];
}

const FALLBACK_RECIPES: Recipe[] = [
  {
    id: "1",
    title: "Creamy Tuscan Garlic Chicken",
    description: "Tender chicken breasts in a rich garlic, sun-dried tomato, and spinach cream sauce.",
    author: "Chef Priya",
    authorAvatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=150",
    image: "https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?auto=format&fit=crop&q=80&w=800",
    prepTime: "25 mins",
    servings: 4,
    rating: 4.9,
    likes: 142,
    tags: ["High Protein", "Gluten-Free", "Dinner"],
  },
  {
    id: "2",
    title: "Vibrant Summer Acai Bowl",
    description: "Packed with antioxidants, fresh berries, sliced banana, and toasted coconut flakes.",
    author: "Marco Rossi",
    authorAvatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=150",
    image: "https://images.unsplash.com/photo-1590301157890-4810ed352733?auto=format&fit=crop&q=80&w=800",
    prepTime: "10 mins",
    servings: 1,
    rating: 4.8,
    likes: 98,
    tags: ["Vegan", "Breakfast", "Quick & Easy"],
  },
  {
    id: "3",
    title: "Authentic Thai Green Curry",
    description: "Fragrant lemongrass, fresh basil, bamboo shoots, and coconut milk with tofu or chicken.",
    author: "Anya Sharma",
    authorAvatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=150",
    image: "https://images.unsplash.com/photo-1455619452474-d2be8b1e70cd?auto=format&fit=crop&q=80&w=800",
    prepTime: "30 mins",
    servings: 3,
    rating: 5.0,
    likes: 210,
    tags: ["Spicy", "Vegan Option", "Halal"],
  },
];

const DIETARY_TAGS = ["All", "Vegan", "Gluten-Free", "High Protein", "Quick & Easy", "Halal", "Desserts"];

export default function Home() {
  const [selectedTag, setSelectedTag] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [likedRecipes, setLikedRecipes] = useState<Record<string, boolean>>({});
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isAddRecipeOpen, setIsAddRecipeOpen] = useState(false);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [user, setUser] = useState<any | null>(null);
  const [recipes, setRecipes] = useState<Recipe[]>(FALLBACK_RECIPES);

  const fetchRecipes = useCallback(async () => {
    let localCustoms: Recipe[] = [];
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem("custom_recipes");
      if (stored) {
        try {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const parsed = JSON.parse(stored).map((item: any) => ({
            id: item.id,
            title: item.title,
            description: item.description,
            author: item.author || "Community Chef",
            authorAvatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=150",
            image: item.image_url,
            prepTime: `${(item.prep_time_min || 0) + (item.cook_time_min || 0)} mins`,
            servings: item.servings || 2,
            rating: 5.0,
            likes: 1,
            tags: item.dietary_tags || [],
          }));
          localCustoms = parsed;
        } catch {
          // ignore
        }
      }
    }

    try {
      const currentUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
      if (!currentUrl || currentUrl.includes("your-exact-project-id") || currentUrl.includes("placeholder")) {
        setRecipes([...localCustoms, ...FALLBACK_RECIPES]);
        return;
      }

      const supabase = createClient();
      const { data, error } = await supabase
        .from("recipes")
        .select(`
          id,
          title,
          description,
          prep_time_min,
          cook_time_min,
          servings,
          dietary_tags,
          image_url,
          created_at,
          user_id,
          profiles:user_id (username, full_name, avatar_url)
        `)
        .order("created_at", { ascending: false });

      if (error) {
        setRecipes([...localCustoms, ...FALLBACK_RECIPES]);
        return;
      }

      if (data && data.length > 0) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const mapped: Recipe[] = data.map((item: any) => {
          const profile = Array.isArray(item.profiles) ? item.profiles[0] : item.profiles;
          return {
            id: item.id,
            title: item.title,
            description: item.description || "",
            author: profile?.full_name || profile?.username || "Community Chef",
            authorAvatar: profile?.avatar_url || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=150",
            image: item.image_url || "https://images.unsplash.com/photo-1495521821757-a1efb6729352?auto=format&fit=crop&q=80&w=800",
            prepTime: `${(item.prep_time_min || 0) + (item.cook_time_min || 0)} mins`,
            servings: item.servings || 2,
            rating: 5.0,
            likes: 1,
            tags: item.dietary_tags || [],
          };
        });
        setRecipes([...localCustoms, ...mapped, ...FALLBACK_RECIPES]);
      } else {
        setRecipes([...localCustoms, ...FALLBACK_RECIPES]);
      }
    } catch {
      setRecipes([...localCustoms, ...FALLBACK_RECIPES]);
    }
  }, []);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const demoUser = localStorage.getItem("demo_user");
      if (demoUser) {
        try {
          setUser(JSON.parse(demoUser));
        } catch {
          // ignore
        }
      }
    }

    try {
      const supabase = createClient();
      supabase.auth.getUser().then(({ data: { user } }) => {
        if (user) setUser(user);
      }).catch(() => {});

      const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
        if (session?.user) setUser(session.user);
      });

      fetchRecipes();
      return () => subscription.unsubscribe();
    } catch {
      fetchRecipes();
    }
  }, [fetchRecipes]);

  const handleSignOut = async () => {
    if (typeof window !== "undefined") {
      localStorage.removeItem("demo_user");
    }
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
    } catch {
      // ignore
    }
    setUser(null);
  };

  const toggleLike = (id: string) => {
    if (!user) {
      setIsAuthOpen(true);
      return;
    }
    setLikedRecipes((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const filteredRecipes = recipes.filter((recipe) => {
    const matchesTag = selectedTag === "All" || recipe.tags.includes(selectedTag);
    const matchesSearch = recipe.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          recipe.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesTag && matchesSearch;
  });

  return (
    <div className="min-h-screen bg-amber-50/40 text-slate-800 font-sans">
      <AuthModal isOpen={isAuthOpen} onClose={() => setIsAuthOpen(false)} />
      <AddRecipeModal
        isOpen={isAddRecipeOpen}
        onClose={() => setIsAddRecipeOpen(false)}
        onRecipeAdded={fetchRecipes}
      />

      {/* Top Navigation */}
      <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-orange-100 px-6 py-4 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-500 to-orange-600 flex items-center justify-center text-white text-xl font-bold shadow-md shadow-orange-500/20">
            🍳
          </div>
          <div>
            <h1 className="font-extrabold text-xl tracking-tight bg-gradient-to-r from-orange-600 to-amber-600 bg-clip-text text-transparent">
              RecipeHub
            </h1>
            <p className="text-xs text-slate-500 font-medium">Community Platform by Anti-Gravity</p>
          </div>
        </div>

        <div className="hidden md:flex items-center gap-2 bg-slate-100/80 px-4 py-2 rounded-full border border-slate-200/60 w-96 focus-within:ring-2 focus-within:ring-orange-500/40 transition">
          <span className="text-slate-400">🔍</span>
          <input
            type="text"
            placeholder="Search recipes or ingredients..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="bg-transparent text-sm w-full outline-none text-slate-700 placeholder:text-slate-400"
          />
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              if (!user) {
                setIsAuthOpen(true);
              } else {
                setIsAddRecipeOpen(true);
              }
            }}
            className="hidden sm:flex items-center gap-2 bg-orange-600 hover:bg-orange-700 text-white text-sm font-semibold px-4 py-2.5 rounded-xl transition shadow-md shadow-orange-600/20 cursor-pointer"
          >
            <span>+</span> Share Recipe
          </button>

          {user ? (
            <div className="flex items-center gap-3">
              <span className="text-xs font-semibold text-slate-700 hidden lg:inline">
                {user.email || user.user_metadata?.full_name}
              </span>
              <button
                onClick={handleSignOut}
                className="text-xs bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-2 rounded-xl font-semibold transition cursor-pointer"
              >
                Sign Out
              </button>
            </div>
          ) : (
            <button
              onClick={() => setIsAuthOpen(true)}
              className="text-xs bg-slate-900 hover:bg-slate-800 text-white px-4 py-2.5 rounded-xl font-semibold transition cursor-pointer shadow-sm"
            >
              Sign In / Register
            </button>
          )}
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative px-6 py-16 max-w-6xl mx-auto text-center">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-orange-100 text-orange-700 text-xs font-semibold mb-4 border border-orange-200">
          <span>✨</span> Powered by Google Anti-Gravity Culinary AI
        </div>
        <h2 className="text-4xl sm:text-5xl font-black text-slate-900 tracking-tight max-w-3xl mx-auto leading-tight">
          Discover, Cook & Share <br />
          <span className="bg-gradient-to-r from-orange-600 via-amber-500 to-yellow-500 bg-clip-text text-transparent">
            Authentic Community Recipes
          </span>
        </h2>
        <p className="mt-4 text-slate-600 text-base sm:text-lg max-w-2xl mx-auto">
          Explore thousands of user-submitted recipes, customize ingredients for your diet, and get real-time culinary guidance.
        </p>

        {/* Dietary Tag Filter */}
        <div className="flex flex-wrap items-center justify-center gap-2 mt-8">
          {DIETARY_TAGS.map((tag) => (
            <button
              key={tag}
              onClick={() => setSelectedTag(tag)}
              className={`px-4 py-2 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                selectedTag === tag
                  ? "bg-slate-900 text-white shadow-md scale-105"
                  : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200/80"
              }`}
            >
              {tag}
            </button>
          ))}
        </div>
      </section>

      {/* Main Content Grid */}
      <main className="max-w-6xl mx-auto px-6 pb-24">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl font-bold text-slate-900">
            {selectedTag === "All" ? "Trending Community Recipes" : `${selectedTag} Recipes`}
          </h3>
          <span className="text-sm text-slate-500">{filteredRecipes.length} recipes found</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredRecipes.map((recipe) => {
            const isLiked = likedRecipes[recipe.id];
            return (
              <article
                key={recipe.id}
                className="bg-white rounded-2xl overflow-hidden border border-slate-100 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col group"
              >
                <div className="relative h-48 overflow-hidden bg-slate-100">
                  <img
                    src={recipe.image}
                    alt={recipe.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute top-3 right-3">
                    <button
                      onClick={() => toggleLike(recipe.id)}
                      className="w-9 h-9 rounded-full bg-white/90 backdrop-blur-md flex items-center justify-center text-lg shadow-md hover:scale-110 transition cursor-pointer"
                    >
                      {isLiked ? "❤️" : "🤍"}
                    </button>
                  </div>
                  <div className="absolute bottom-3 left-3 flex gap-1.5 flex-wrap">
                    {recipe.tags.map((t) => (
                      <span
                        key={t}
                        className="bg-black/60 backdrop-blur-md text-white text-[10px] font-semibold px-2.5 py-1 rounded-md"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
                      <span className="flex items-center gap-1">⏱️ {recipe.prepTime}</span>
                      <span className="flex items-center gap-1 text-amber-500 font-semibold">
                        ⭐ {recipe.rating}
                      </span>
                    </div>
                    <h4 className="font-bold text-lg text-slate-900 group-hover:text-orange-600 transition-colors line-clamp-1">
                      {recipe.title}
                    </h4>
                    <p className="text-slate-600 text-xs mt-2 line-clamp-2 leading-relaxed">
                      {recipe.description}
                    </p>
                  </div>

                  <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <img
                        src={recipe.authorAvatar}
                        alt={recipe.author}
                        className="w-7 h-7 rounded-full object-cover"
                      />
                      <span className="text-xs font-medium text-slate-700">{recipe.author}</span>
                    </div>
                    <span className="text-xs text-slate-400 font-medium">
                      {recipe.likes + (isLiked ? 1 : 0)} likes
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </main>

      {/* Floating Culinary Assistant Banner */}
      <div className="fixed bottom-6 right-6 bg-slate-900 text-white p-4 rounded-2xl shadow-2xl border border-slate-700 max-w-sm flex items-center gap-4 z-30">
        <div className="text-3xl">🤖</div>
        <div>
          <h5 className="font-bold text-sm">Culinary AI Ready</h5>
          <p className="text-xs text-slate-300">Ask me for substitutions, meal plans, or ingredient search!</p>
        </div>
      </div>
    </div>
  );
}
