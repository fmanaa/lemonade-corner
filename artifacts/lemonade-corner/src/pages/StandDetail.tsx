import { Link, useLocation, useParams } from "wouter";
import { useGetStand, useGetStandStats, useListProducts, getGetStandQueryKey, getGetStandStatsQueryKey, getListProductsQueryKey } from "@workspace/api-client-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { HeartHandshake, Store, MapPin, Loader2, ArrowLeft } from "lucide-react";

export default function StandDetail() {
  const params = useParams();
  const standId = params.id ? parseInt(params.id) : 0;
  
  const { data: stand, isLoading: isLoadingStand } = useGetStand(standId, {
    query: {
      enabled: !!standId,
      queryKey: getGetStandQueryKey(standId)
    }
  });

  const { data: stats } = useGetStandStats(standId, {
    query: {
      enabled: !!standId,
      queryKey: getGetStandStatsQueryKey(standId)
    }
  });

  const { data: products, isLoading: isLoadingProducts } = useListProducts(
    { standId },
    {
      query: {
        enabled: !!standId,
        queryKey: ["products", "stand", standId],
      },
    }
  );

  if (isLoadingStand || isLoadingProducts) {
    return (
      <div className="min-h-screen flex flex-col bg-background">
        <Navbar />
        <div className="flex-1 flex items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </div>
    );
  }

  if (!stand) {
    return (
      <div className="min-h-screen flex flex-col bg-background">
        <Navbar />
        <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
          <h2 className="text-2xl font-serif font-bold mb-4">Stand not found</h2>
          <Link href="/browse">
            <Button>Back to Marketplace</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar />
      
      <main className="flex-1">
        {/* Banner */}
        <div className="h-48 md:h-64 bg-muted relative w-full">
          {stand.bannerUrl ? (
            <img src={stand.bannerUrl} alt={stand.name} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full bg-secondary/20 flex items-center justify-center">
              <Store className="h-16 w-16 text-secondary/30" />
            </div>
          )}
          <div className="absolute top-4 left-4">
            <Link href="/browse">
              <Button variant="secondary" size="sm" className="rounded-full shadow-md bg-white text-foreground hover:bg-muted">
                <ArrowLeft className="h-4 w-4 mr-2" /> Back
              </Button>
            </Link>
          </div>
        </div>

        <div className="container max-w-screen-xl mx-auto px-4 md:px-8 relative">
          {/* Stand Header Info */}
          <div className="flex flex-col md:flex-row gap-6 md:gap-8 items-start -mt-16 mb-12">
            <div className="h-32 w-32 rounded-full border-4 border-background bg-primary/10 flex items-center justify-center overflow-hidden shrink-0 shadow-lg">
              {stand.logoUrl ? (
                <img src={stand.logoUrl} alt={stand.name} className="w-full h-full object-cover" />
              ) : (
                <span className="font-serif font-bold text-5xl text-primary">{stand.name.charAt(0)}</span>
              )}
            </div>
            
            <div className="flex-1 pt-2 md:pt-20">
              <h1 className="text-4xl font-serif font-bold mb-2">{stand.name}</h1>
              <p className="text-xl text-muted-foreground mb-4">by {stand.kidName}</p>
              <div className="prose prose-sm md:prose-base max-w-none text-muted-foreground">
                <p>{stand.description}</p>
              </div>
            </div>
            
            <div className="w-full md:w-80 pt-2 md:pt-20 shrink-0">
              <Card className="bg-accent/10 border-accent/20">
                <CardContent className="p-6">
                  <div className="flex items-center gap-3 mb-4 text-accent-foreground font-medium">
                    <HeartHandshake className="h-6 w-6" />
                    <span>Giving Back</span>
                  </div>
                  <p className="text-sm font-bold text-foreground mb-1">{stand.charityName}</p>
                  <p className="text-sm text-muted-foreground mb-4">
                    Lemonade Corner donates {stand.charityPercent}% of every sale to this charity on the seller's behalf.
                  </p>
                  {stats && stats.charityDonated > 0 && (
                    <div className="bg-background rounded-lg p-3 text-center border">
                      <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider mb-1">Donated so far</p>
                      <p className="text-xl font-bold font-serif text-accent-foreground">${stats.charityDonated.toFixed(2)}</p>
                    </div>
                  )}
                </CardContent>
              </Card>

              {stand.pickupEnabled && (
                <Card className="mt-4 bg-secondary/10 border-secondary/20">
                  <CardContent className="p-6">
                    <div className="flex items-center gap-3 mb-3 text-secondary-foreground font-medium">
                      <MapPin className="h-5 w-5" />
                      <span>Local Pickup Available</span>
                    </div>
                    <div className="text-sm text-foreground/90 leading-relaxed">
                      {stand.pickupStreet && <p>{stand.pickupStreet}</p>}
                      <p>
                        {[stand.pickupCity, stand.pickupRegion, stand.pickupPostalCode].filter(Boolean).join(", ")}
                      </p>
                      <p className="text-muted-foreground">
                        {stand.pickupCountry === "US" ? "United States" : stand.pickupCountry === "CA" ? "Canada" : ""}
                      </p>
                    </div>
                    {stand.pickupNotes && (
                      <p className="text-xs text-muted-foreground mt-3 pt-3 border-t border-secondary/20">
                        {stand.pickupNotes}
                      </p>
                    )}
                  </CardContent>
                </Card>
              )}
            </div>
          </div>

          <hr className="my-12 border-border" />

          {/* Products Grid */}
          <div className="mb-24">
            <h2 className="text-3xl font-serif font-bold mb-8">Shop {stand.kidName}'s Items</h2>
            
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
                        <p className="text-sm text-muted-foreground mb-3">{product.category}</p>
                        
                        <div className="mt-auto">
                          <div className="text-xs font-medium text-accent-foreground bg-accent/20 px-2.5 py-1 rounded w-fit flex items-center">
                            <HeartHandshake className="h-3 w-3 mr-1.5" />
                            {stand.charityPercent}% to charity
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="text-center py-24 bg-muted/20 rounded-2xl border border-dashed">
                <p className="text-xl text-muted-foreground font-serif">This stand doesn't have any products yet.</p>
              </div>
            )}
          </div>
        </div>
      </main>
      
      <Footer />
    </div>
  );
}
