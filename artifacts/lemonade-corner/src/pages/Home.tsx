import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { useGetMarketplaceStats, useGetFeatured, useGetRecentActivity, useListCategories } from "@workspace/api-client-react";
import { ArrowRight, HeartHandshake, Store, TrendingUp, SunMedium, ShoppingBag, Sparkles, Tag, Activity } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { formatDistanceToNow } from "date-fns";

export default function Home() {
  const { data: stats } = useGetMarketplaceStats();
  const { data: featured } = useGetFeatured();
  const { data: activity } = useGetRecentActivity();
  const { data: categories } = useListCategories();

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar />
      
      {/* Hero Section */}
      <section className="relative overflow-hidden pt-6 pb-20">
        <div className="absolute inset-0 z-0 bg-[radial-gradient(circle_at_top_right,_var(--tw-gradient-stops))] from-primary/20 via-background to-background"></div>
        <div className="container max-w-screen-xl relative z-10 px-4 md:px-8 mx-auto flex flex-col items-center text-center">
          <img src="/logo.png" alt="Lemonade Corner" className="h-56 w-auto mb-6" />
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary-foreground text-sm font-medium mb-6">
            <SunMedium className="h-4 w-4 text-primary" />
            Summer sun, weekend fun, and young entrepreneurs getting it done!
          </div>
          <h1 className="text-5xl md:text-7xl font-serif font-bold text-foreground mb-6 max-w-4xl tracking-tight leading-tight">
            A Joyful Marketplace for <span className="text-primary italic">Little Makers</span>
          </h1>
          <p className="text-xl text-muted-foreground mb-10 max-w-2xl">
            Support kid entrepreneurs selling their handmade crafts, treats, and treasures. Lemonade Corner donates a portion of every sale to a charity chosen by each family.
          </p>
          <div className="flex flex-col sm:flex-row gap-4">
            <Link href="/browse">
              <Button size="lg" className="text-lg px-8 rounded-full h-14 shadow-lg hover-elevate">
                Explore the Market <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            </Link>
            <Link href="/register">
              <Button size="lg" variant="outline" className="text-lg px-8 rounded-full h-14 bg-background hover-elevate-2 border-primary/20 hover:border-primary/50 text-primary">
                Start a Stand
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      {stats && (
        <section className="pt-6 pb-4 bg-primary/5 border-y border-primary/10">
          <div className="container max-w-screen-xl mx-auto px-4 md:px-8">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
              <div className="flex flex-col items-center text-center space-y-2">
                <div className="h-16 w-16 bg-secondary/10 rounded-full flex items-center justify-center mb-2">
                  <Store className="h-8 w-8 text-secondary" />
                </div>
                <span className="text-4xl font-serif font-bold text-foreground">{stats.totalStands}</span>
                <span className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Active Stands</span>
              </div>
              <div className="flex flex-col items-center text-center space-y-2">
                <div className="h-16 w-16 bg-primary/10 rounded-full flex items-center justify-center mb-2">
                  <ShoppingBag className="h-8 w-8 text-primary" />
                </div>
                <span className="text-4xl font-serif font-bold text-foreground">{stats.totalProducts}</span>
                <span className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Handmade Items</span>
              </div>
              <div className="flex flex-col items-center text-center space-y-2">
                <div className="h-16 w-16 bg-accent/10 rounded-full flex items-center justify-center mb-2">
                  <TrendingUp className="h-8 w-8 text-accent-foreground" />
                </div>
                <span className="text-4xl font-serif font-bold text-foreground">${stats.totalKidEarnings.toFixed(2)}</span>
                <span className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Kids' Earnings</span>
              </div>
              <div className="flex flex-col items-center text-center space-y-2">
                <div className="h-16 w-16 bg-destructive/10 rounded-full flex items-center justify-center mb-2">
                  <HeartHandshake className="h-8 w-8 text-destructive" />
                </div>
                <span className="text-4xl font-serif font-bold text-foreground">${stats.totalCharityDonated.toFixed(2)}</span>
                <span className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Charity Donated</span>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Main Content */}
      <main className="flex-1 container max-w-screen-xl mx-auto px-4 pt-20 pb-20 md:px-8 space-y-32">
        
        {/* Categories */}
        {categories && categories.length > 0 && (
          <section>
            <div className="flex items-center gap-2 mb-8">
              <Tag className="h-6 w-6 text-primary" />
              <h2 className="text-3xl font-serif font-bold">Shop by Category</h2>
            </div>
            <div className="flex flex-wrap gap-4">
              {categories.map((cat) => (
                <Link key={cat.category} href={`/browse?category=${encodeURIComponent(cat.category)}`}>
                  <Button variant="outline" className="h-auto py-3 px-6 rounded-2xl border-2 hover:border-primary/50 hover:bg-primary/5 text-base font-medium flex flex-col items-start gap-1">
                    <span>{cat.category}</span>
                    <span className="text-xs text-muted-foreground font-normal">{cat.count} items</span>
                  </Button>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Featured Stands */}
        {featured?.featuredStands && featured.featuredStands.length > 0 && (
          <section className="-mt-12">
            <div className="flex justify-between items-end mb-10">
              <div className="flex items-center gap-2">
                <Sparkles className="h-8 w-8 text-secondary" />
                <div>
                  <h2 className="text-3xl font-serif font-bold mb-1">Featured Stands</h2>
                  <p className="text-muted-foreground">Discover these amazing young makers.</p>
                </div>
              </div>
              <Link href="/browse">
                <Button variant="ghost" className="font-medium hover:text-primary">
                  See all <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {featured.featuredStands.map((stand) => (
                <Link key={stand.id} href={`/stands/${stand.id}`}>
                  <Card className="overflow-hidden hover-elevate cursor-pointer border-2 border-border/50 group h-full transition-all duration-300 hover:border-primary/50 hover:shadow-lg">
                    <div className="h-40 bg-muted relative overflow-hidden">
                      {stand.bannerUrl ? (
                         <img src={stand.bannerUrl} alt={stand.name} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
                      ) : (
                         <div className="w-full h-full bg-secondary/20 flex items-center justify-center transition-transform duration-500 group-hover:scale-105">
                            <Store className="h-12 w-12 text-secondary/50" />
                         </div>
                      )}
                    </div>
                    <CardContent className="p-6 relative pt-12 flex flex-col items-center text-center">
                      <div className="absolute -top-12 left-1/2 -translate-x-1/2 h-24 w-24 rounded-full border-4 border-background bg-primary/10 flex items-center justify-center overflow-hidden shadow-sm">
                        {stand.logoUrl ? (
                          <img src={stand.logoUrl} alt={stand.name} className="w-full h-full object-cover" />
                        ) : (
                          <span className="font-serif font-bold text-4xl text-primary">{stand.name.charAt(0)}</span>
                        )}
                      </div>
                      <h3 className="font-serif text-2xl font-bold mb-1 group-hover:text-primary transition-colors">{stand.name}</h3>
                      <p className="text-sm font-medium text-muted-foreground mb-4">by {stand.kidName}</p>
                      <p className="text-sm text-foreground/80 mb-6 line-clamp-2">{stand.description}</p>
                      
                      <div className="mt-auto flex items-center text-xs font-bold uppercase tracking-wider text-accent-foreground bg-accent/20 px-4 py-2 rounded-full">
                        <HeartHandshake className="h-4 w-4 mr-2" />
                        {stand.charityPercent}% donated to {stand.charityName}
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Featured Products */}
        {featured?.featuredProducts && featured.featuredProducts.length > 0 && (
          <section className="-mt-12">
            <div className="flex justify-between items-end mb-10">
              <div className="flex items-center gap-2">
                <ShoppingBag className="h-8 w-8 text-primary" />
                <div>
                  <h2 className="text-3xl font-serif font-bold mb-1">Fresh Finds</h2>
                  <p className="text-muted-foreground">Handpicked items just added to the market.</p>
                </div>
              </div>
              <Link href="/browse">
                <Button variant="ghost" className="font-medium hover:text-primary">
                  See all <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
              {featured.featuredProducts.map((product) => (
                <Link key={product.id} href={`/products/${product.id}`}>
                  <Card className="overflow-hidden hover-elevate cursor-pointer border-border/50 group h-full flex flex-col transition-all duration-300 hover:border-primary/40 hover:shadow-lg">
                    <div className="aspect-square bg-muted relative overflow-hidden">
                      {product.imageUrl ? (
                        <img src={product.imageUrl} alt={product.name} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
                      ) : (
                        <div className="w-full h-full bg-secondary/10 flex items-center justify-center transition-transform duration-500 group-hover:scale-105">
                          <span className="text-secondary/40 font-serif text-4xl">{product.name.charAt(0)}</span>
                        </div>
                      )}
                      {product.stock <= 0 && (
                        <div className="absolute inset-0 bg-background/60 backdrop-blur-sm flex items-center justify-center">
                          <span className="bg-foreground text-background px-3 py-1 font-bold text-sm rounded-full tracking-wider uppercase">Sold Out</span>
                        </div>
                      )}
                    </div>
                    <CardContent className="p-5 flex flex-col flex-1">
                      <div className="flex justify-between items-start gap-2 mb-2">
                        <h3 className="font-serif text-lg font-bold group-hover:text-primary transition-colors line-clamp-1">{product.name}</h3>
                        <span className="font-bold text-lg text-primary">${product.price.toFixed(2)}</span>
                      </div>
                      <p className="text-sm text-muted-foreground mb-4 line-clamp-1">by {product.kidName} at {product.standName}</p>
                      
                      <div className="mt-auto">
                        <div className="text-xs font-medium text-accent-foreground bg-accent/10 border border-accent/20 px-2.5 py-1.5 rounded-md w-fit flex items-center">
                          <HeartHandshake className="h-3 w-3 mr-1.5 text-accent-foreground" />
                          Charity Item
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Recent Activity */}
        {activity && activity.length > 0 && (
          <section className="-mt-12 max-w-4xl mx-auto">
            <div className="text-center mb-10">
              <div className="inline-flex items-center justify-center h-12 w-12 rounded-full bg-secondary/10 mb-4">
                <Activity className="h-6 w-6 text-secondary" />
              </div>
              <h2 className="text-3xl font-serif font-bold mb-2">Live from Lemonade Corner</h2>
              <p className="text-muted-foreground">See what our young entrepreneurs are up to right now.</p>
            </div>
            
            <div className="bg-white rounded-3xl border shadow-sm p-6 md:p-8">
              <div className="space-y-6">
                {activity.slice(0, 5).map((item) => (
                  <div key={item.id} className="flex gap-4 items-start pb-6 border-b last:border-0 last:pb-0">
                    <div className={`mt-1 h-10 w-10 rounded-full flex items-center justify-center shrink-0 ${
                      item.type === 'sale' ? 'bg-accent/20 text-accent-foreground' :
                      item.type === 'new_stand' ? 'bg-primary/20 text-primary-foreground' :
                      'bg-secondary/20 text-secondary-foreground'
                    }`}>
                      {item.type === 'sale' && <HeartHandshake className="h-5 w-5" />}
                      {item.type === 'new_stand' && <Store className="h-5 w-5 text-primary" />}
                      {item.type === 'new_product' && <Sparkles className="h-5 w-5 text-secondary" />}
                    </div>
                    <div>
                      <p className="text-foreground font-medium text-lg leading-snug">
                        {item.message}
                      </p>
                      <p className="text-sm text-muted-foreground mt-1 flex items-center gap-2">
                        <span>{formatDistanceToNow(new Date(item.createdAt), { addSuffix: true })}</span>
                        {item.amount && (
                          <>
                            <span className="h-1 w-1 bg-border rounded-full"></span>
                            <span className="font-bold text-accent-foreground">+${item.amount.toFixed(2)} donated by Lemonade Corner</span>
                          </>
                        )}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

      </main>
      
      <Footer />
    </div>
  );
}
