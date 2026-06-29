"use client";

import React, { useState } from "react";
import { createClient } from "@/lib/supabase/client";

interface AddRecipeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRecipeAdded: () => void;
}

export default function AddRecipeModal({ isOpen, onClose, onRecipeAdded }: AddRecipeModalProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [ingredientsStr, setIngredientsStr] = useState("");
  const [instructionsStr, setInstructionsStr] = useState("");
  const [prepTimeMin, setPrepTimeMin] = useState(20);
  const [cookTimeMin, setCookTimeMin] = useState(15);
  const [servings, setServings] = useState(4);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [imageUrl, setImageUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const AVAILABLE_TAGS = ["Vegan", "Gluten-Free", "High Protein", "Quick & Easy", "Halal", "Desserts", "Dinner"];

  const toggleTag = (tag: string) => {
    if (selectedTags.includes(tag)) {
      setSelectedTags(selectedTags.filter((t) => t !== tag));
    } else {
      setSelectedTags([...selectedTags, tag]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const demoUserStr = typeof window !== "undefined" ? localStorage.getItem("demo_user") : null;
    const demoUser = demoUserStr ? JSON.parse(demoUserStr) : null;

    const newRecipeData = {
      id: "local-rec-" + Date.now(),
      title,
      description,
      ingredients: ingredientsStr.split("\n").filter((i) => i.trim() !== ""),
      instructions: instructionsStr.split("\n").filter((i) => i.trim() !== ""),
      prep_time_min: prepTimeMin,
      cook_time_min: cookTimeMin,
      servings,
      dietary_tags: selectedTags,
      image_url: imageUrl || "https://images.unsplash.com/photo-1495521821757-a1efb6729352?auto=format&fit=crop&q=80&w=800",
      created_at: new Date().toISOString(),
      author: demoUser?.user_metadata?.full_name || demoUser?.email || "Chef You",
    };

    // If unconfigured or offline, save locally
    if (!supabaseUrl || supabaseUrl.includes("your-exact-project-id") || supabaseUrl.includes("placeholder")) {
      const existing = JSON.parse(localStorage.getItem("custom_recipes") || "[]");
      localStorage.setItem("custom_recipes", JSON.stringify([newRecipeData, ...existing]));
      setLoading(false);
      onRecipeAdded();
      onClose();
      return;
    }

    try {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      
      const { error: insertError } = await supabase.from("recipes").insert([
        {
          user_id: user?.id || demoUser?.id || "local-user-1",
          title,
          description,
          ingredients: newRecipeData.ingredients,
          instructions: newRecipeData.instructions,
          prep_time_min: prepTimeMin,
          cook_time_min: cookTimeMin,
          servings,
          dietary_tags: selectedTags,
          image_url: newRecipeData.image_url,
        },
      ]);

      if (insertError) throw insertError;

      onRecipeAdded();
      onClose();
    } catch (err: unknown) {
      console.warn("Saving recipe to local storage fallback:", err);
      const existing = JSON.parse(localStorage.getItem("custom_recipes") || "[]");
      localStorage.setItem("custom_recipes", JSON.stringify([newRecipeData, ...existing]));
      onRecipeAdded();
      onClose();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-100 relative my-8">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 font-bold text-lg cursor-pointer"
        >
          ✕
        </button>

        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-500 to-orange-600 flex items-center justify-center text-white text-xl font-bold">
            🍲
          </div>
          <div>
            <h3 className="text-xl font-bold text-slate-900">Share Your Recipe</h3>
            <p className="text-xs text-slate-500">Add a new culinary masterpiece to the community</p>
          </div>
        </div>

        {error && (
          <div className="p-3 rounded-xl text-xs bg-red-50 text-red-600 border border-red-200 mb-4">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Recipe Title *</label>
            <input
              type="text"
              required
              placeholder="e.g., Creamy Tuscan Garlic Pasta"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/40"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Short Description</label>
            <textarea
              rows={2}
              placeholder="Briefly describe your dish..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/40"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Prep (mins)</label>
              <input
                type="number"
                value={prepTimeMin}
                onChange={(e) => setPrepTimeMin(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/40"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Cook (mins)</label>
              <input
                type="number"
                value={cookTimeMin}
                onChange={(e) => setCookTimeMin(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/40"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Servings</label>
              <input
                type="number"
                value={servings}
                onChange={(e) => setServings(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/40"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Ingredients (1 per line) *</label>
            <textarea
              rows={3}
              required
              placeholder="500g Pasta&#10;2 cloves Garlic&#10;1 cup Heavy Cream"
              value={ingredientsStr}
              onChange={(e) => setIngredientsStr(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/40 font-mono"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Step-by-Step Instructions (1 per line) *</label>
            <textarea
              rows={3}
              required
              placeholder="Boil pasta in salted water.&#10;Sauté garlic in olive oil.&#10;Mix together and serve warm."
              value={instructionsStr}
              onChange={(e) => setInstructionsStr(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/40 font-mono"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Image URL (Optional)</label>
            <input
              type="url"
              placeholder="https://images.unsplash.com/..."
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/40"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-2">Dietary Tags</label>
            <div className="flex flex-wrap gap-1.5">
              {AVAILABLE_TAGS.map((tag) => {
                const isSelected = selectedTags.includes(tag);
                return (
                  <button
                    type="button"
                    key={tag}
                    onClick={() => toggleTag(tag)}
                    className={`px-3 py-1 rounded-full text-xs font-semibold transition cursor-pointer ${
                      isSelected
                        ? "bg-orange-600 text-white shadow-sm"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-4">
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-orange-600 hover:bg-orange-700 text-white font-semibold py-3 rounded-xl transition shadow-md shadow-orange-600/20 text-sm cursor-pointer disabled:opacity-50"
            >
              {loading ? "Publishing Recipe..." : "Publish Recipe"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
