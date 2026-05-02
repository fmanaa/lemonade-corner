import { useState } from "react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Input } from "@/components/ui/input";
import { useListProducts, useListStands, useListCategories } from "@workspace/api-client-react";
import { Link } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Search, HeartHandshake, Store, Filter } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Browse() {
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [category, setCategory] = useState<string | undefined>();
  const [activeTab, setActiveTab] = useState("products");

  const { data: products } = useListProducts({ 
    query: { 
      queryKey: ["products", debouncedSearch, category], 
    },
    request: {
      url: `/api/products?${new URLSearchParams({
        ...(debouncedSearch ? { search: debouncedSearch } : {}),
        ...(category ? { category } : {})
      })}`
    } as any
  });

  const { data: stands } = useListStands({
    query: {
      queryKey: ["stands", debouncedSearch],
    },
    request: {
      url: `/api/stands?${new URLSearchParams({
        ...(debouncedSearch ? { search: debouncedSearch } : {})
      })}`
    } as any
  });

  const { data: categories } = useListCategories();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setDebouncedSearch(search);
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar />
      
      <main className="flex-1 container max-w-screen-xl mx-auto px-4 py-12 md:px-8">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10 gap-6">
          <div>
            <h1 className="text-4xl font-serif font-bold text-foreground mb-2">Marketplace</h1>
            <p className="text-muted-foreground text-lg">Discover handmade goods from talented kids.</p>
          </div>
          
          <form onSubmit={handleSearch} className="w-full md:w-auto flex gap-2">
            <div className="relative w-full md:w-80">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
              <Input 
                type="search" 
                placeholder="Search products and stands..." 
                className="pl-10 h-12 rounded-full bg-white shadow-sm"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <Button type="submit" className="h-12 rounded-full px-6">Search</Button>
          </form>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
            <TabsList className="bg-muted/50 p-1 h-auto rounded-full">
              <TabsTrigger value="products" className="rounded-full px-6 py-2.5 text-base">Products</TabsTrigger>
              <TabsTrigger value="stands" className="rounded-full px-6 py-2.5 text-base">Stands</TabsTrigger>
            </TabsList>
            
            {activeTab === "products" && categories && categories.length > 0 && (
              <div className="flex gap-2 overflow-x-auto w-full sm:w-auto pb-2 sm:pb-0 scrollbar-hide">
                <Button 
                  variant={!category ? "default" : "outline"}
                  size="sm"
                  className="rounded-full whitespace-nowrap"
                  onClick={() => setCategory(undefined)}
                >
                  All
                </Button>
                {categories.map((c) => (
                  <Button 
                    key={c.category}
                    variant={category === c.category ? "default" : "outline"}
                    size="sm"
                    className="rounded-full whitespace-nowrap"
                    onClick={() => setCategory(c.category)}
                  >
                    {c.category} ({c.count})
                  </Button>
                ))}
              </div>
            )}
          </div>

          <TabsContent value="products" className="mt-0">
            {products && products.length > 0 ? (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                {products.map((product) => (
                  <Link key={product.id} href={`/products/${product.id}`}>
                    <Card className="overflow-hidden hover-elevate cursor-pointer border-card-border/50 group h-full flex flex-col transition-all duration-300 hover:border-primary/40 hover:shadow-lg">
                      <div className="aspect-square bg-muted relative overflow-hidden">
                        {product.imageUrl ? (
                          <img src={product.imageUrl} alt={product.name} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
                        ) : (
                          <div className="w-full h-full bg-secondary/10 flex items-center justify-center">
                            <span className="text-secondary/40 font-serif text-4xl">{product.name.charAt(0)}</span>
                          </div>
                        )}
                        {product.stock <= 0 && (
                          <div className="absolute inset-0 bg-background/60 backdrop-blur-sm flex items-center justify-center">
                            <span className="bg-foreground text-background px-3 py-1 font-bold text-sm rounded-full tracking-wider uppercase">Sold Out</span>
                          </div>
                        )}
                      </div>
                      <CardContent className="p-4 flex flex-col flex-1">
                        <div className="flex justify-between items-start gap-2 mb-1">
                          <h3 className="font-serif text-lg font-bold group-hover:text-primary transition-colors line-clamp-1">{product.name}</h3>
                          <span className="font-bold text-lg">${product.price.toFixed(2)}</span>
                        </div>
                        <p className="text-sm text-muted-foreground mb-3 line-clamp-1">by {product.standName}</p>
                        
                        <div className="mt-auto">
                          <div className="text-xs font-medium text-accent-foreground bg-accent/20 px-2.5 py-1 rounded w-fit flex items-center">
                            <HeartHandshake className="h-3 w-3 mr-1.5" />
                            Charity Item
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="text-center py-24 bg-muted/20 rounded-2xl border border-dashed">
                <p className="text-xl text-muted-foreground font-serif">No products found.</p>
                <Button variant="link" onClick={() => { setSearch(""); setDebouncedSearch(""); setCategory(undefined); }} className="mt-2">Clear filters</Button>
              </div>
            )}
          </TabsContent>

          <TabsContent value="stands" className="mt-0">
            {stands && stands.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {stands.map((stand) => (
                  <Link key={stand.id} href={`/stands/${stand.id}`}>
                    <Card className="overflow-hidden hover-elevate cursor-pointer border-card-border/50 group h-full transition-colors hover:border-primary/50">
                      <div className="h-32 bg-muted relative">
                        {stand.bannerUrl ? (
                           <img src={stand.bannerUrl} alt={stand.name} className="w-full h-full object-cover" />
                        ) : (
                           <div className="w-full h-full bg-secondary/20 flex items-center justify-center">
                              <Store className="h-10 w-10 text-secondary/50" />
                           </div>
                        )}
                      </div>
                      <CardContent className="p-6 relative pt-12">
                        <div className="absolute -top-10 left-6 h-16 w-16 rounded-full border-4 border-background bg-primary/10 flex items-center justify-center overflow-hidden">
                          {stand.logoUrl ? (
                            <img src={stand.logoUrl} alt={stand.name} className="w-full h-full object-cover" />
                          ) : (
                            <span className="font-serif font-bold text-2xl text-primary">{stand.name.charAt(0)}</span>
                          )}
                        </div>
                        <h3 className="font-serif text-xl font-bold mb-1 group-hover:text-primary transition-colors">{stand.name}</h3>
                        <p className="text-sm text-muted-foreground mb-4 line-clamp-2">{stand.description}</p>
                        
                        <div className="flex items-center text-sm font-medium text-accent-foreground bg-accent/20 px-3 py-1.5 rounded-md w-fit">
                          <HeartHandshake className="h-4 w-4 mr-2" />
                          {stand.charityPercent}% donated to {stand.charityName}
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="text-center py-24 bg-muted/20 rounded-2xl border border-dashed">
                <p className="text-xl text-muted-foreground font-serif">No stands found.</p>
                <Button variant="link" onClick={() => { setSearch(""); setDebouncedSearch(""); }} className="mt-2">Clear filters</Button>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </main>
      
      <Footer />
    </div>
  );
}
