import React, { useState, useEffect } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { getDocFromServer, doc } from 'firebase/firestore';
import { auth, signInWithGoogle, logout, db } from './lib/firebase';
import { Recipe } from './types';
import { recipeService } from './services/recipeService';
import { aiService } from './services/aiService';
import { 
  Plus, 
  Search, 
  ChefHat, 
  LogOut, 
  LogIn, 
  Clock, 
  Users, 
  Trash2, 
  Edit, 
  ExternalLink,
  Sparkles,
  ChevronLeft,
  X,
  Check,
  MessageSquare,
  Send,
  Loader2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import ReactMarkdown from 'react-markdown';
import { cn } from './lib/utils';

// --- Error Boundary ---
class ErrorBoundary extends React.Component<{ children: React.ReactNode }, { hasError: boolean, error: any }> {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: any) {
    return { hasError: true, error };
  }

  render() {
    if (this.state.hasError) {
      let message = "Something went wrong.";
      try {
        const parsed = JSON.parse(this.state.error.message);
        if (parsed.error) message = parsed.error;
      } catch (e) {
        message = this.state.error.message || message;
      }
      return (
        <div className="min-h-screen flex items-center justify-center bg-stone-50 p-4">
          <div className="bg-white p-8 rounded-3xl shadow-xl max-w-md w-full text-center border border-stone-200">
            <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-6">
              <X size={32} />
            </div>
            <h2 className="text-2xl font-serif font-bold text-stone-900 mb-4">Oops!</h2>
            <p className="text-stone-600 mb-8">{message}</p>
            <button 
              onClick={() => window.location.reload()}
              className="w-full py-3 bg-stone-900 text-white rounded-xl font-medium hover:bg-stone-800 transition-colors"
            >
              Try Again
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

// --- Components ---

const ChatBot = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<{ role: 'user' | 'model', text: string }[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [chat, setChat] = useState<any>(null);
  const scrollRef = React.useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMessage = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', text: userMessage }]);
    setIsLoading(true);

    try {
      let currentChat = chat;
      if (!currentChat) {
        currentChat = aiService.createChat();
        setChat(currentChat);
      }

      const response = await currentChat.sendMessage({ message: userMessage });
      setMessages(prev => [...prev, { role: 'model', text: response.text || '' }]);
    } catch (error) {
      console.error("Chat Error:", error);
      setMessages(prev => [...prev, { role: 'model', text: "Sorry, I'm having trouble connecting right now. Please try again later." }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed bottom-6 right-6 z-[100]">
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="absolute bottom-20 right-0 w-[400px] h-[600px] bg-white rounded-[2rem] shadow-2xl border border-stone-200 flex flex-col overflow-hidden"
          >
            <div className="p-6 bg-stone-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-white/10 rounded-xl flex items-center justify-center">
                  <ChefHat size={20} className="text-amber-400" />
                </div>
                <div>
                  <h3 className="font-serif font-bold">FlavorBot</h3>
                  <p className="text-[10px] text-stone-400 uppercase tracking-widest">Culinary Assistant</p>
                </div>
              </div>
              <button onClick={() => setIsOpen(false)} className="p-2 hover:bg-white/10 rounded-full transition-colors">
                <X size={20} />
              </button>
            </div>

            <div ref={scrollRef} className="flex-1 overflow-y-auto p-6 space-y-4 bg-stone-50/50">
              {messages.length === 0 && (
                <div className="text-center py-12">
                  <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-sm border border-stone-100">
                    <Sparkles size={24} className="text-amber-500" />
                  </div>
                  <p className="text-stone-500 text-sm">Hi! I'm FlavorBot. Ask me anything about cooking, recipes, or meal planning!</p>
                </div>
              )}
              {messages.map((msg, i) => (
                <div key={i} className={cn(
                  "flex",
                  msg.role === 'user' ? "justify-end" : "justify-start"
                )}>
                  <div className={cn(
                    "max-w-[80%] p-4 rounded-2xl text-sm shadow-sm",
                    msg.role === 'user' 
                      ? "bg-stone-900 text-white rounded-tr-none" 
                      : "bg-white text-stone-800 border border-stone-100 rounded-tl-none"
                  )}>
                    <div className="prose prose-sm prose-stone max-w-none prose-p:mb-0">
                      <ReactMarkdown>
                        {msg.text}
                      </ReactMarkdown>
                    </div>
                  </div>
                </div>
              ))}
              {isLoading && (
                <div className="flex justify-start">
                  <div className="bg-white p-4 rounded-2xl rounded-tl-none border border-stone-100 shadow-sm">
                    <Loader2 size={16} className="animate-spin text-stone-400" />
                  </div>
                </div>
              )}
            </div>

            <form onSubmit={handleSend} className="p-4 bg-white border-t border-stone-100 flex gap-2">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask FlavorBot..."
                className="flex-1 bg-stone-50 border border-stone-200 rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-stone-900"
              />
              <button
                type="submit"
                disabled={!input.trim() || isLoading}
                className="p-2 bg-stone-900 text-white rounded-xl hover:bg-stone-800 disabled:opacity-50 transition-all active:scale-95"
              >
                <Send size={20} />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-14 h-14 bg-stone-900 text-white rounded-2xl shadow-xl flex items-center justify-center hover:bg-stone-800 transition-all active:scale-95 group relative"
      >
        {isOpen ? <X size={24} /> : <MessageSquare size={24} />}
        {!isOpen && (
          <span className="absolute right-full mr-4 px-3 py-1 bg-stone-900 text-white text-xs rounded-lg opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
            Chat with FlavorBot
          </span>
        )}
      </button>
    </div>
  );
};

const Navbar = ({ user }: { user: User | null }) => (
  <nav className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-stone-200 px-6 py-4">
    <div className="max-w-7xl mx-auto flex items-center justify-between">
      <div className="flex items-center gap-2">
        <div className="w-10 h-10 bg-stone-900 text-white rounded-xl flex items-center justify-center">
          <ChefHat size={24} />
        </div>
        <span className="text-xl font-serif font-bold tracking-tight text-stone-900">FlavorFolio</span>
      </div>
      
      <div className="flex items-center gap-4">
        {user ? (
          <div className="flex items-center gap-4">
            <div className="hidden sm:flex flex-col items-end">
              <span className="text-sm font-medium text-stone-900">{user.displayName}</span>
              <button onClick={logout} className="text-xs text-stone-500 hover:text-red-600 transition-colors">Sign Out</button>
            </div>
            <img 
              src={user.photoURL || `https://ui-avatars.com/api/?name=${user.displayName}`} 
              alt="Profile" 
              className="w-10 h-10 rounded-full border border-stone-200"
              referrerPolicy="no-referrer"
            />
          </div>
        ) : (
          <button 
            onClick={signInWithGoogle}
            className="flex items-center gap-2 px-4 py-2 bg-stone-900 text-white rounded-xl text-sm font-medium hover:bg-stone-800 transition-all active:scale-95"
          >
            <LogIn size={18} />
            <span>Sign In</span>
          </button>
        )}
      </div>
    </div>
  </nav>
);

const RecipeCard = ({ recipe, onClick }: { recipe: Recipe, onClick: () => void }) => (
  <motion.div 
    layout
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    whileHover={{ y: -4 }}
    onClick={onClick}
    className="group bg-white rounded-3xl overflow-hidden border border-stone-200 shadow-sm hover:shadow-xl transition-all cursor-pointer"
  >
    <div className="aspect-[4/3] relative overflow-hidden bg-stone-100">
      <img 
        src={recipe.imageUrl || `https://picsum.photos/seed/${recipe.title}/800/600`} 
        alt={recipe.title}
        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
        referrerPolicy="no-referrer"
      />
      <div className="absolute top-4 right-4">
        <span className="px-3 py-1 bg-white/90 backdrop-blur-sm rounded-full text-[10px] font-bold uppercase tracking-wider text-stone-900 shadow-sm">
          {recipe.tags[0] || 'Recipe'}
        </span>
      </div>
    </div>
    <div className="p-6">
      <h3 className="text-xl font-serif font-bold text-stone-900 mb-2 line-clamp-1">{recipe.title}</h3>
      <p className="text-stone-500 text-sm line-clamp-2 mb-4 h-10">{recipe.description || 'A delicious homemade dish.'}</p>
      <div className="flex items-center gap-4 text-stone-400 text-xs font-medium">
        <div className="flex items-center gap-1">
          <Clock size={14} />
          <span>{(recipe.prepTime || 0) + (recipe.cookTime || 0)}m</span>
        </div>
        <div className="flex items-center gap-1">
          <Users size={14} />
          <span>{recipe.servings || 4} servings</span>
        </div>
      </div>
    </div>
  </motion.div>
);

const RecipeForm = ({ 
  initialData, 
  onSave, 
  onCancel 
}: { 
  initialData?: Partial<Recipe>, 
  onSave: (data: any) => void, 
  onCancel: () => void 
}) => {
  const [formData, setFormData] = useState({
    title: initialData?.title || '',
    description: initialData?.description || '',
    ingredients: initialData?.ingredients?.join('\n') || '',
    instructions: initialData?.instructions || '',
    prepTime: initialData?.prepTime || 0,
    cookTime: initialData?.cookTime || 0,
    servings: initialData?.servings || 4,
    tags: initialData?.tags?.join(', ') || '',
    imageUrl: initialData?.imageUrl || '',
    isPublic: initialData?.isPublic ?? true
  });

  const [isGenerating, setIsGenerating] = useState(false);
  const [isSuggestingTags, setIsSuggestingTags] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('');

  const handleAiGenerate = async () => {
    if (!aiPrompt) return;
    setIsGenerating(true);
    try {
      const generated = await aiService.generateRecipe(aiPrompt);
      setFormData({
        ...formData,
        title: generated.title || '',
        description: generated.description || '',
        ingredients: generated.ingredients?.join('\n') || '',
        instructions: generated.instructions || '',
        prepTime: generated.prepTime || 0,
        cookTime: generated.cookTime || 0,
        servings: generated.servings || 4,
        tags: generated.tags?.join(', ') || ''
      });
    } catch (error) {
      console.error(error);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSuggestTags = async () => {
    if (!formData.title) return;
    setIsSuggestingTags(true);
    try {
      const suggested = await aiService.suggestTags(formData.title, formData.description);
      setFormData(prev => ({
        ...prev,
        tags: prev.tags ? `${prev.tags}, ${suggested}` : suggested
      }));
    } catch (error) {
      console.error(error);
    } finally {
      setIsSuggestingTags(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      ...formData,
      ingredients: formData.ingredients.split('\n').filter(i => i.trim()),
      tags: formData.tags.split(',').map(t => t.trim()).filter(t => t),
      prepTime: Number(formData.prepTime),
      cookTime: Number(formData.cookTime),
      servings: Number(formData.servings)
    });
  };

  return (
    <div className="max-w-4xl mx-auto bg-white rounded-3xl border border-stone-200 shadow-2xl overflow-hidden">
      <div className="p-8 border-b border-stone-100 flex items-center justify-between bg-stone-50/50">
        <h2 className="text-2xl font-serif font-bold text-stone-900">
          {initialData?.id ? 'Edit Recipe' : 'Create New Recipe'}
        </h2>
        <button onClick={onCancel} className="p-2 hover:bg-stone-200 rounded-full transition-colors">
          <X size={24} />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="p-8 space-y-8">
        {/* AI Helper Section */}
        {!initialData?.id && (
          <div className="p-6 bg-stone-900 rounded-2xl text-white">
            <div className="flex items-center gap-2 mb-4">
              <Sparkles className="text-amber-400" size={20} />
              <h3 className="font-bold">AI Recipe Assistant</h3>
            </div>
            <div className="flex gap-2">
              <input 
                type="text" 
                placeholder="e.g., A spicy vegan pasta with sun-dried tomatoes..."
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                className="flex-1 bg-white/10 border border-white/20 rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
              <button 
                type="button"
                onClick={handleAiGenerate}
                disabled={isGenerating}
                className="px-6 py-2 bg-amber-400 text-stone-900 rounded-xl font-bold text-sm hover:bg-amber-300 disabled:opacity-50 transition-all"
              >
                {isGenerating ? 'Generating...' : 'Generate'}
              </button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="space-y-6">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-stone-400 mb-2">Title</label>
              <input 
                required
                type="text" 
                value={formData.title}
                onChange={(e) => setFormData({...formData, title: e.target.value})}
                className="w-full px-4 py-3 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-stone-900 outline-none transition-all"
                placeholder="Grandma's Secret Lasagna"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-stone-400 mb-2">Description</label>
              <textarea 
                value={formData.description}
                onChange={(e) => setFormData({...formData, description: e.target.value})}
                className="w-full px-4 py-3 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-stone-900 outline-none transition-all h-24 resize-none"
                placeholder="A brief story about this dish..."
              />
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-400 mb-2">Prep (m)</label>
                <input 
                  type="number" 
                  value={formData.prepTime}
                  onChange={(e) => setFormData({...formData, prepTime: Number(e.target.value)})}
                  className="w-full px-4 py-3 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-stone-900 outline-none transition-all"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-400 mb-2">Cook (m)</label>
                <input 
                  type="number" 
                  value={formData.cookTime}
                  onChange={(e) => setFormData({...formData, cookTime: Number(e.target.value)})}
                  className="w-full px-4 py-3 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-stone-900 outline-none transition-all"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-400 mb-2">Servings</label>
                <input 
                  type="number" 
                  value={formData.servings}
                  onChange={(e) => setFormData({...formData, servings: Number(e.target.value)})}
                  className="w-full px-4 py-3 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-stone-900 outline-none transition-all"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-stone-400 mb-2">Image URL</label>
              <input 
                type="text" 
                value={formData.imageUrl}
                onChange={(e) => setFormData({...formData, imageUrl: e.target.value})}
                className="w-full px-4 py-3 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-stone-900 outline-none transition-all"
                placeholder="https://images.unsplash.com/..."
              />
            </div>
          </div>

          <div className="space-y-6">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-stone-400 mb-2">Ingredients (One per line)</label>
              <textarea 
                required
                value={formData.ingredients}
                onChange={(e) => setFormData({...formData, ingredients: e.target.value})}
                className="w-full px-4 py-3 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-stone-900 outline-none transition-all h-48 resize-none font-mono text-sm"
                placeholder="2 cups flour&#10;1 tsp salt..."
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-stone-400 mb-2">Instructions (Markdown supported)</label>
              <textarea 
                required
                value={formData.instructions}
                onChange={(e) => setFormData({...formData, instructions: e.target.value})}
                className="w-full px-4 py-3 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-stone-900 outline-none transition-all h-48 resize-none font-mono text-sm"
                placeholder="### Step 1&#10;Preheat oven to 350F..."
              />
            </div>
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-400">Tags (Comma separated)</label>
                <button 
                  type="button"
                  onClick={handleSuggestTags}
                  disabled={isSuggestingTags || !formData.title}
                  className="text-[10px] font-bold uppercase tracking-widest text-amber-600 hover:text-amber-700 disabled:opacity-50 flex items-center gap-1"
                >
                  <Sparkles size={10} />
                  Suggest Tags
                </button>
              </div>
              <input 
                type="text" 
                value={formData.tags}
                onChange={(e) => setFormData({...formData, tags: e.target.value})}
                className="w-full px-4 py-3 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-stone-900 outline-none transition-all"
                placeholder="Italian, Dinner, Vegetarian"
              />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between pt-8 border-t border-stone-100">
          <label className="flex items-center gap-3 cursor-pointer group">
            <div className={cn(
              "w-12 h-6 rounded-full transition-all relative",
              formData.isPublic ? "bg-stone-900" : "bg-stone-200"
            )}>
              <div className={cn(
                "absolute top-1 w-4 h-4 bg-white rounded-full transition-all",
                formData.isPublic ? "left-7" : "left-1"
              )} />
            </div>
            <input 
              type="checkbox" 
              className="hidden" 
              checked={formData.isPublic}
              onChange={(e) => setFormData({...formData, isPublic: e.target.checked})}
            />
            <span className="text-sm font-medium text-stone-600 group-hover:text-stone-900">Make Public</span>
          </label>

          <div className="flex gap-4">
            <button 
              type="button"
              onClick={onCancel}
              className="px-8 py-3 text-stone-600 font-medium hover:text-stone-900 transition-colors"
            >
              Cancel
            </button>
            <button 
              type="submit"
              className="px-8 py-3 bg-stone-900 text-white rounded-xl font-bold hover:bg-stone-800 shadow-lg shadow-stone-200 transition-all active:scale-95"
            >
              {initialData?.id ? 'Update Recipe' : 'Save Recipe'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};

const RecipeDetail = ({ 
  recipe, 
  onBack, 
  onEdit, 
  onDelete,
  isOwner 
}: { 
  recipe: Recipe, 
  onBack: () => void, 
  onEdit: () => void, 
  onDelete: () => void,
  isOwner: boolean
}) => {
  const [analysis, setAnalysis] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const handleAnalyze = async () => {
    setIsAnalyzing(true);
    try {
      const result = await aiService.analyzeRecipe(recipe);
      setAnalysis(result);
    } catch (error) {
      console.error(error);
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="max-w-5xl mx-auto bg-white rounded-[2rem] border border-stone-200 shadow-2xl overflow-hidden"
    >
      <div className="relative h-[400px]">
        <img 
          src={recipe.imageUrl || `https://picsum.photos/seed/${recipe.title}/1200/800`} 
          alt={recipe.title}
          className="w-full h-full object-cover"
          referrerPolicy="no-referrer"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
        <button 
          onClick={onBack}
          className="absolute top-6 left-6 p-3 bg-white/20 backdrop-blur-md text-white rounded-2xl hover:bg-white/30 transition-all"
        >
          <ChevronLeft size={24} />
        </button>
        
        <div className="absolute bottom-8 left-8 right-8 text-white">
          <div className="flex flex-wrap gap-2 mb-4">
            {recipe.tags.map(tag => (
              <span key={tag} className="px-3 py-1 bg-white/20 backdrop-blur-md rounded-full text-[10px] font-bold uppercase tracking-wider">
                {tag}
              </span>
            ))}
          </div>
          <h1 className="text-5xl font-serif font-bold mb-2">{recipe.title}</h1>
          <p className="text-white/80 max-w-2xl">{recipe.description}</p>
        </div>
      </div>

      <div className="p-12 grid grid-cols-1 lg:grid-cols-3 gap-12">
        <div className="lg:col-span-1 space-y-12">
          <div className="flex items-center justify-between p-6 bg-stone-50 rounded-3xl border border-stone-100">
            <div className="text-center">
              <div className="text-stone-400 text-[10px] font-bold uppercase tracking-widest mb-1">Prep</div>
              <div className="text-xl font-bold text-stone-900">{recipe.prepTime || 0}m</div>
            </div>
            <div className="w-px h-8 bg-stone-200" />
            <div className="text-center">
              <div className="text-stone-400 text-[10px] font-bold uppercase tracking-widest mb-1">Cook</div>
              <div className="text-xl font-bold text-stone-900">{recipe.cookTime || 0}m</div>
            </div>
            <div className="w-px h-8 bg-stone-200" />
            <div className="text-center">
              <div className="text-stone-400 text-[10px] font-bold uppercase tracking-widest mb-1">Serves</div>
              <div className="text-xl font-bold text-stone-900">{recipe.servings || 4}</div>
            </div>
          </div>

          <div>
            <h3 className="text-xl font-serif font-bold text-stone-900 mb-6 flex items-center justify-between">
              <div className="flex items-center gap-2">
                Ingredients
                <span className="text-xs font-sans font-normal text-stone-400">({recipe.ingredients.length})</span>
              </div>
            </h3>
            <ul className="space-y-4">
              {recipe.ingredients.map((ing, i) => (
                <li key={i} className="flex items-start gap-3 text-stone-600 group">
                  <div className="mt-1.5 w-1.5 h-1.5 rounded-full bg-stone-300 group-hover:bg-stone-900 transition-colors" />
                  <span className="text-sm leading-relaxed">{ing}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="pt-8 border-t border-stone-100 space-y-4">
            <button 
              onClick={handleAnalyze}
              disabled={isAnalyzing}
              className="w-full flex items-center justify-center gap-2 py-4 bg-stone-900 text-white rounded-xl font-bold hover:bg-stone-800 transition-all shadow-lg shadow-stone-200 disabled:opacity-50"
            >
              {isAnalyzing ? <Loader2 className="animate-spin" size={20} /> : <Sparkles size={20} className="text-amber-400" />}
              Analyze with Gemini
            </button>

            {isOwner && (
              <div className="flex gap-4">
                <button 
                  onClick={onEdit}
                  className="flex-1 flex items-center justify-center gap-2 py-3 bg-stone-100 text-stone-900 rounded-xl font-bold hover:bg-stone-200 transition-all"
                >
                  <Edit size={18} />
                  Edit
                </button>
                <button 
                  onClick={onDelete}
                  className="flex-1 flex items-center justify-center gap-2 py-3 bg-red-50 text-red-600 rounded-xl font-bold hover:bg-red-100 transition-all"
                >
                  <Trash2 size={18} />
                  Delete
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-2 space-y-12">
          {analysis && (
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-8 bg-amber-50 rounded-[2rem] border border-amber-100"
            >
              <div className="flex items-center gap-2 mb-4">
                <Sparkles className="text-amber-500" size={24} />
                <h3 className="text-xl font-serif font-bold text-stone-900">Gemini Insights</h3>
              </div>
              <div className="prose prose-stone prose-amber max-w-none">
                <ReactMarkdown>{analysis}</ReactMarkdown>
              </div>
              <button 
                onClick={() => setAnalysis(null)}
                className="mt-6 text-sm font-bold text-amber-600 hover:text-amber-700 uppercase tracking-widest"
              >
                Dismiss
              </button>
            </motion.div>
          )}

          <div>
            <h3 className="text-xl font-serif font-bold text-stone-900 mb-6">Instructions</h3>
            <div className="prose prose-stone max-w-none prose-p:text-stone-600 prose-li:text-stone-600 prose-headings:font-serif prose-headings:text-stone-900">
              <ReactMarkdown>{recipe.instructions}</ReactMarkdown>
            </div>
          </div>
          
          <div className="pt-12 border-t border-stone-100 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-stone-100 rounded-full flex items-center justify-center text-stone-400">
                <Users size={20} />
              </div>
              <div>
                <div className="text-[10px] font-bold uppercase tracking-widest text-stone-400">Created By</div>
                <div className="text-sm font-bold text-stone-900">{recipe.authorName}</div>
              </div>
            </div>
            <div className="text-right">
              <div className="text-[10px] font-bold uppercase tracking-widest text-stone-400">Last Updated</div>
              <div className="text-sm font-medium text-stone-500">
                {recipe.updatedAt?.toDate().toLocaleDateString()}
              </div>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

// --- Main App ---

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [view, setView] = useState<'home' | 'create' | 'edit' | 'detail'>('home');
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'my'>('all');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function testConnection() {
      try {
        await getDocFromServer(doc(db, 'test', 'connection'));
      } catch (error) {
        if(error instanceof Error && error.message.includes('the client is offline')) {
          console.error("Please check your Firebase configuration. ");
        }
      }
    }
    testConnection();

    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setIsLoading(false);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    let unsubscribe: () => void;
    if (filter === 'my' && user) {
      unsubscribe = recipeService.subscribeToUserRecipes(user.uid, setRecipes);
    } else {
      unsubscribe = recipeService.subscribeToPublicRecipes(setRecipes);
    }
    return () => unsubscribe?.();
  }, [filter, user]);

  const handleSaveRecipe = async (data: any) => {
    try {
      if (view === 'edit' && selectedRecipe?.id) {
        await recipeService.updateRecipe(selectedRecipe.id, data);
      } else {
        await recipeService.createRecipe(data);
      }
      setView('home');
      setSelectedRecipe(null);
    } catch (error) {
      console.error(error);
    }
  };

  const handleDeleteRecipe = async (id: string) => {
    if (!confirm('Are you sure you want to delete this recipe?')) return;
    try {
      await recipeService.deleteRecipe(id);
      setView('home');
      setSelectedRecipe(null);
    } catch (error) {
      console.error(error);
    }
  };

  const filteredRecipes = recipes.filter(r => 
    r.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    r.tags.some(t => t.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-stone-50">
        <motion.div 
          animate={{ rotate: 360 }}
          transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
          className="text-stone-300"
        >
          <ChefHat size={48} />
        </motion.div>
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-stone-50 font-sans text-stone-900 selection:bg-stone-900 selection:text-white">
        <Navbar user={user} />

        <main className="max-w-7xl mx-auto px-6 py-12">
          <AnimatePresence mode="wait">
            {view === 'home' && (
              <motion.div 
                key="home"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="space-y-12"
              >
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-8">
                  <div className="space-y-4">
                    <h1 className="text-6xl font-serif font-bold tracking-tight">
                      Discover <span className="italic text-stone-400">Flavor</span>
                    </h1>
                    <p className="text-stone-500 max-w-md text-lg">
                      Explore our curated collection of community recipes or create your own culinary masterpiece.
                    </p>
                  </div>
                  
                  <div className="flex flex-col sm:flex-row gap-4">
                    <div className="relative group">
                      <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-stone-400 group-focus-within:text-stone-900 transition-colors" size={20} />
                      <input 
                        type="text" 
                        placeholder="Search recipes or tags..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="pl-12 pr-6 py-4 bg-white border border-stone-200 rounded-2xl w-full sm:w-80 focus:ring-2 focus:ring-stone-900 outline-none transition-all shadow-sm"
                      />
                    </div>
                    {user && (
                      <button 
                        onClick={() => setView('create')}
                        className="flex items-center justify-center gap-2 px-8 py-4 bg-stone-900 text-white rounded-2xl font-bold hover:bg-stone-800 shadow-lg shadow-stone-200 transition-all active:scale-95"
                      >
                        <Plus size={20} />
                        <span>New Recipe</span>
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-8 border-b border-stone-200 pb-4">
                  <button 
                    onClick={() => setFilter('all')}
                    className={cn(
                      "text-sm font-bold uppercase tracking-widest transition-all relative pb-4",
                      filter === 'all' ? "text-stone-900" : "text-stone-400 hover:text-stone-600"
                    )}
                  >
                    Community
                    {filter === 'all' && <motion.div layoutId="tab" className="absolute bottom-0 left-0 right-0 h-0.5 bg-stone-900" />}
                  </button>
                  {user && (
                    <button 
                      onClick={() => setFilter('my')}
                      className={cn(
                        "text-sm font-bold uppercase tracking-widest transition-all relative pb-4",
                        filter === 'my' ? "text-stone-900" : "text-stone-400 hover:text-stone-600"
                      )}
                    >
                      My Kitchen
                      {filter === 'my' && <motion.div layoutId="tab" className="absolute bottom-0 left-0 right-0 h-0.5 bg-stone-900" />}
                    </button>
                  )}
                </div>

                {filteredRecipes.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
                    {filteredRecipes.map(recipe => (
                      <RecipeCard 
                        key={recipe.id} 
                        recipe={recipe} 
                        onClick={() => {
                          setSelectedRecipe(recipe);
                          setView('detail');
                        }}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-24 bg-white rounded-[3rem] border border-stone-100">
                    <div className="w-20 h-20 bg-stone-50 rounded-full flex items-center justify-center mx-auto mb-6 text-stone-200">
                      <Search size={40} />
                    </div>
                    <h3 className="text-2xl font-serif font-bold text-stone-900 mb-2">No recipes found</h3>
                    <p className="text-stone-500">Try adjusting your search or create a new recipe.</p>
                  </div>
                )}
              </motion.div>
            )}

            {view === 'create' && (
              <motion.div 
                key="create"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
              >
                <RecipeForm 
                  onSave={handleSaveRecipe}
                  onCancel={() => setView('home')}
                />
              </motion.div>
            )}

            {view === 'edit' && selectedRecipe && (
              <motion.div 
                key="edit"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
              >
                <RecipeForm 
                  initialData={selectedRecipe}
                  onSave={handleSaveRecipe}
                  onCancel={() => setView('detail')}
                />
              </motion.div>
            )}

            {view === 'detail' && selectedRecipe && (
              <motion.div 
                key="detail"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                <RecipeDetail 
                  recipe={selectedRecipe}
                  onBack={() => setView('home')}
                  onEdit={() => setView('edit')}
                  onDelete={() => handleDeleteRecipe(selectedRecipe.id!)}
                  isOwner={user?.uid === selectedRecipe.authorId}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </main>

        <footer className="bg-white border-t border-stone-200 py-12 mt-24">
          <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-8">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-stone-900 text-white rounded-lg flex items-center justify-center">
                <ChefHat size={18} />
              </div>
              <span className="text-lg font-serif font-bold text-stone-900">FlavorFolio</span>
            </div>
            <div className="text-stone-400 text-sm">
              © 2026 FlavorFolio. Crafted for food lovers.
            </div>
            <div className="flex gap-6">
              <a href="#" className="text-stone-400 hover:text-stone-900 transition-colors"><ExternalLink size={20} /></a>
            </div>
          </div>
        </footer>

        <ChatBot />
      </div>
    </ErrorBoundary>
  );
}
