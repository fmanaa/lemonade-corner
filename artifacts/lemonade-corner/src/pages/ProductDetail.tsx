import { useState } from "react";
import { Link, useLocation, useParams } from "wouter";
import { useGetProduct, useGetStand, useAddToCart, useGetMe, getGetProductQueryKey, getGetStandQueryKey, getGetCartQueryKey } from "@workspace/api-client-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { HeartHandshake, Loader2, ArrowLeft, ShoppingCart, Minus, Plus, Check, ChevronLeft, ChevronRight, Sparkles } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";

export default function ProductDetail() {
  const params = useParams();
  const productId = params.id ? parseInt(params.id) : 0;
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [quantity, setQuantity] = useState(1);
  const [activeImg, setActiveImg] = useState(0);
  const [personalizationRequest, setPersonalizationRequest] = useState("");

  const { data: product, isLoading: isLoadingProduct } = useGetProduct(productId, {
    query: {
      enabled: !!productId,
      queryKey: getGetProductQueryKey(productId)
    }
  });

  const standId = product?.standId;
  const { data: stand } = useGetStand(standId || 0, {
    query: {
      enabled: !!standId,
      queryKey: getGetStandQueryKey(standId || 0)
    }
  });

  const { data: currentUser } = useGetMe();
  const addToCartMutation = useAddToCart();

  const handleAddToCart = () => {
    if (!product) return;
    if (!currentUser) {
      toast({
        title: "Please log in",
        description: "You need an account to add items to your cart.",
      });
      setLocation("/login");
      return;
    }
    addToCartMutation.mutate({
      data: {
        productId: product.id,
        quantity,
        personalizationRequest: product.personalizationEnabled && personalizationRequest.trim()
          ? personalizationRequest.trim()
          : undefined,
      }
    }, {
      onSuccess: () => {
        toast({
          title: "Added to cart!",
          description: `${quantity}x ${product.name} added to your cart.`,
        });
        queryClient.invalidateQueries({ queryKey: getGetCartQueryKey() });
      },
      onError: (err: any) => {
        const status = err?.response?.status ?? err?.status;
        if (status === 401) {
          toast({
            title: "Please log in",
            description: "Your session expired. Please sign in again.",
            variant: "destructive",
          });
          setLocation("/login");
          return;
        }
        toast({
          title: "Couldn't add to cart",
          description: err?.message || "Please try again.",
          variant: "destructive",
        });
      },
    });
  };

  if (isLoadingProduct) {
    return (
      <div className="min-h-screen flex flex-col bg-background">
        <Navbar />
        <div className="flex-1 flex items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen flex flex-col bg-background">
        <Navbar />
        <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
          <h2 className="text-2xl font-serif font-bold mb-4">Product not found</h2>
          <Link href="/browse"><Button>Back to Marketplace</Button></Link>
        </div>
      </div>
    );
  }

  const images: string[] = product.images?.length
    ? product.images
    : product.imageUrl
      ? [product.imageUrl]
      : [];

  const isOutOfStock = product.stock <= 0;
  const clampedActive = Math.min(activeImg, Math.max(0, images.length - 1));

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar />

      <main className="flex-1 container max-w-screen-xl mx-auto px-4 py-8 md:py-12 md:px-8">
        <div className="mb-6">
          <Link href={`/stands/${product.standId}`}>
            <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground">
              <ArrowLeft className="h-4 w-4 mr-2" /> Back to {product.standName}
            </Button>
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-12 lg:gap-16">
          {/* Image gallery */}
          <div className="flex flex-col gap-3">
            {/* Main image */}
            <div className="aspect-square bg-muted rounded-2xl overflow-hidden relative shadow-sm border border-border/50">
              {images.length > 0 ? (
                <img
                  src={images[clampedActive]}
                  alt={product.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-secondary/10 flex items-center justify-center">
                  <span className="text-secondary/40 font-serif text-8xl">{product.name.charAt(0)}</span>
                </div>
              )}

              {/* Prev/next arrows when multiple images */}
              {images.length > 1 && (
                <>
                  <button
                    onClick={() => setActiveImg((clampedActive - 1 + images.length) % images.length)}
                    className="absolute left-2 top-1/2 -translate-y-1/2 bg-background/80 hover:bg-background rounded-full p-1.5 shadow transition-colors"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button
                    onClick={() => setActiveImg((clampedActive + 1) % images.length)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 bg-background/80 hover:bg-background rounded-full p-1.5 shadow transition-colors"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                  <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5">
                    {images.map((_, i) => (
                      <button
                        key={i}
                        onClick={() => setActiveImg(i)}
                        className={`h-1.5 rounded-full transition-all ${i === clampedActive ? "w-4 bg-primary" : "w-1.5 bg-white/60"}`}
                      />
                    ))}
                  </div>
                </>
              )}

              {isOutOfStock && (
                <div className="absolute inset-0 bg-background/60 backdrop-blur-sm flex items-center justify-center">
                  <span className="bg-foreground text-background px-6 py-2 font-bold text-xl rounded-full tracking-wider uppercase">Sold Out</span>
                </div>
              )}
            </div>

            {/* Thumbnail strip */}
            {images.length > 1 && (
              <div className="flex gap-2 overflow-x-auto pb-1">
                {images.map((src, i) => (
                  <button
                    key={i}
                    onClick={() => setActiveImg(i)}
                    className={`shrink-0 h-16 w-16 rounded-lg overflow-hidden border-2 transition-all ${
                      i === clampedActive
                        ? "border-primary ring-1 ring-primary"
                        : "border-border/40 hover:border-border opacity-70 hover:opacity-100"
                    }`}
                  >
                    <img src={src} alt={`View ${i + 1}`} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Product Details */}
          <div className="flex flex-col">
            <div className="mb-6">
              <div className="flex justify-between items-start mb-2">
                <h1 className="text-4xl font-serif font-bold">{product.name}</h1>
                <span className="text-3xl font-bold text-primary">${product.price.toFixed(2)}</span>
              </div>
              <p className="text-lg text-muted-foreground mb-4">
                Made by <Link href={`/stands/${product.standId}`} className="font-medium text-foreground hover:text-primary transition-colors hover:underline">{product.kidName}</Link> at {product.standName}
              </p>

              <div className="inline-flex items-center text-sm font-medium text-accent-foreground bg-accent/20 px-3 py-1.5 rounded-full mb-6">
                <HeartHandshake className="h-4 w-4 mr-2" />
                {stand ? (
                  <span>Lemonade Corner donates {stand.charityPercent}% of this sale to {stand.charityName}</span>
                ) : (
                  <span>A portion of this sale goes to charity</span>
                )}
              </div>
            </div>

            <div className="prose prose-base text-foreground/80 mb-10 max-w-none">
              <p className="whitespace-pre-line">{product.description}</p>
            </div>

            {/* Personalization box — shown only when seller enables it */}
            {product.personalizationEnabled && (
              <div className="mb-6 p-5 rounded-xl border-2 border-primary/30 bg-primary/5 space-y-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-primary shrink-0" />
                  <span className="font-semibold text-sm">Personalization Available</span>
                </div>
                {product.personalizationOptions && (
                  <p className="text-sm text-foreground/70 leading-relaxed">{product.personalizationOptions}</p>
                )}
                <Textarea
                  placeholder="Enter your personalization request here…"
                  rows={3}
                  value={personalizationRequest}
                  onChange={(e) => setPersonalizationRequest(e.target.value)}
                  className="bg-white/80 text-sm"
                />
              </div>
            )}

            <div className="mt-auto space-y-6 bg-muted/30 p-6 rounded-xl border border-border/50">
              <div className="flex items-center justify-between">
                <span className="font-medium">Quantity</span>
                <div className="flex items-center gap-4">
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-10 w-10 rounded-full"
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    disabled={quantity <= 1 || isOutOfStock}
                  >
                    <Minus className="h-4 w-4" />
                  </Button>
                  <span className="font-bold text-lg w-4 text-center">{quantity}</span>
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-10 w-10 rounded-full"
                    onClick={() => setQuantity(Math.min(product.stock, quantity + 1))}
                    disabled={quantity >= product.stock || isOutOfStock}
                  >
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              <div className="pt-4 border-t border-border flex flex-col gap-3">
                <Button
                  size="lg"
                  className="w-full h-14 text-lg rounded-full shadow-md hover-elevate"
                  onClick={handleAddToCart}
                  disabled={isOutOfStock || addToCartMutation.isPending}
                >
                  {addToCartMutation.isPending ? (
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                  ) : addToCartMutation.isSuccess ? (
                    <Check className="mr-2 h-5 w-5" />
                  ) : (
                    <ShoppingCart className="mr-2 h-5 w-5" />
                  )}
                  {addToCartMutation.isSuccess ? "Added to Cart" : isOutOfStock ? "Out of Stock" : "Add to Cart"}
                </Button>
                <p className="text-center text-sm text-muted-foreground">{product.stock} available in stock</p>
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
