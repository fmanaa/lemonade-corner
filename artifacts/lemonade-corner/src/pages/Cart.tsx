import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useGetCart, useRemoveFromCart, useCreateOrder, getGetCartQueryKey } from "@workspace/api-client-react";
import { useGetMe } from "@workspace/api-client-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Checkbox } from "@/components/ui/checkbox";
import { Trash2, HeartHandshake, ArrowRight, Store, ShoppingCart, Loader2, MapPin, Truck, AlertCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";

const CANADIAN_PROVINCES = [
  { code: "AB", name: "Alberta" },
  { code: "BC", name: "British Columbia" },
  { code: "MB", name: "Manitoba" },
  { code: "NB", name: "New Brunswick" },
  { code: "NL", name: "Newfoundland and Labrador" },
  { code: "NS", name: "Nova Scotia" },
  { code: "NT", name: "Northwest Territories" },
  { code: "NU", name: "Nunavut" },
  { code: "ON", name: "Ontario" },
  { code: "PE", name: "Prince Edward Island" },
  { code: "QC", name: "Quebec" },
  { code: "SK", name: "Saskatchewan" },
  { code: "YT", name: "Yukon" },
];

const US_STATES = [
  { code: "AL", name: "Alabama" }, { code: "AK", name: "Alaska" },
  { code: "AZ", name: "Arizona" }, { code: "AR", name: "Arkansas" },
  { code: "CA", name: "California" }, { code: "CO", name: "Colorado" },
  { code: "CT", name: "Connecticut" }, { code: "DE", name: "Delaware" },
  { code: "FL", name: "Florida" }, { code: "GA", name: "Georgia" },
  { code: "HI", name: "Hawaii" }, { code: "ID", name: "Idaho" },
  { code: "IL", name: "Illinois" }, { code: "IN", name: "Indiana" },
  { code: "IA", name: "Iowa" }, { code: "KS", name: "Kansas" },
  { code: "KY", name: "Kentucky" }, { code: "LA", name: "Louisiana" },
  { code: "ME", name: "Maine" }, { code: "MD", name: "Maryland" },
  { code: "MA", name: "Massachusetts" }, { code: "MI", name: "Michigan" },
  { code: "MN", name: "Minnesota" }, { code: "MS", name: "Mississippi" },
  { code: "MO", name: "Missouri" }, { code: "MT", name: "Montana" },
  { code: "NE", name: "Nebraska" }, { code: "NV", name: "Nevada" },
  { code: "NH", name: "New Hampshire" }, { code: "NJ", name: "New Jersey" },
  { code: "NM", name: "New Mexico" }, { code: "NY", name: "New York" },
  { code: "NC", name: "North Carolina" }, { code: "ND", name: "North Dakota" },
  { code: "OH", name: "Ohio" }, { code: "OK", name: "Oklahoma" },
  { code: "OR", name: "Oregon" }, { code: "PA", name: "Pennsylvania" },
  { code: "RI", name: "Rhode Island" }, { code: "SC", name: "South Carolina" },
  { code: "SD", name: "South Dakota" }, { code: "TN", name: "Tennessee" },
  { code: "TX", name: "Texas" }, { code: "UT", name: "Utah" },
  { code: "VT", name: "Vermont" }, { code: "VA", name: "Virginia" },
  { code: "WA", name: "Washington" }, { code: "WV", name: "West Virginia" },
  { code: "WI", name: "Wisconsin" }, { code: "WY", name: "Wyoming" },
];

export default function Cart() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data: user } = useGetMe();

  const [shippingMethod, setShippingMethod] = useState<"pickup" | "shipping">("shipping");
  const [pickupConfirmed, setPickupConfirmed] = useState(false);
  const [contactEmail, setContactEmail] = useState("");
  const [shippingName, setShippingName] = useState("");
  const [shippingCountry, setShippingCountry] = useState<"CA" | "US">("CA");
  const [shippingProvinceState, setShippingProvinceState] = useState("");
  const [shippingStreet, setShippingStreet] = useState("");
  const [shippingStreet2, setShippingStreet2] = useState("");
  const [shippingCity, setShippingCity] = useState("");
  const [shippingPostalCode, setShippingPostalCode] = useState("");
  const [shippingPhone, setShippingPhone] = useState("");

  const regionOptions = shippingCountry === "CA" ? CANADIAN_PROVINCES : US_STATES;
  const regionLabel = shippingCountry === "CA" ? "Province" : "State";

  const { data: cart, isLoading: isLoadingCart } = useGetCart({
    query: {
      queryKey: getGetCartQueryKey()
    }
  });

  const removeFromCartMutation = useRemoveFromCart();
  const createOrderMutation = useCreateOrder();

  const handleRemove = (itemId: number) => {
    removeFromCartMutation.mutate(
      { cartItemId: itemId },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetCartQueryKey() });
        }
      }
    );
  };

  const handleCheckout = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setLocation("/login");
      return;
    }

    if (!cart || cart.items.length === 0) return;

    if (shippingMethod === "pickup") {
      if (!allStandsAllowPickup) {
        toast({
          title: "Pickup not available",
          description: "One or more stands in your cart don't offer local pickup.",
          variant: "destructive",
        });
        return;
      }
      if (!pickupConfirmed) {
        toast({
          title: "Please confirm pickup",
          description: "You must confirm you can pick up from the listed address(es).",
          variant: "destructive",
        });
        return;
      }
    }

    const regionName = regionOptions.find(r => r.code === shippingProvinceState)?.name ?? shippingProvinceState;
    const countryName = shippingCountry === "CA" ? "Canada" : "United States";
    const street = shippingStreet2.trim()
      ? `${shippingStreet}, ${shippingStreet2}`
      : shippingStreet;
    const phoneLine = shippingPhone.trim() ? ` (Phone: ${shippingPhone})` : "";
    const fullAddress = shippingMethod === "shipping"
      ? `${street}, ${shippingCity}, ${regionName} ${shippingPostalCode}, ${countryName}${phoneLine}`
      : undefined;

    createOrderMutation.mutate({
      data: {
        shippingMethod,
        contactEmail,
        shippingName,
        shippingAddress: fullAddress,
      }
    }, {
      onSuccess: (resp: any) => {
        if (resp?.checkoutUrl) {
          // Break out of any parent iframe (e.g. Replit canvas preview) so
          // Stripe Checkout can load — Stripe refuses to render in iframes.
          try {
            if (window.top && window.top !== window.self) {
              window.top.location.href = resp.checkoutUrl;
              return;
            }
          } catch {
            // Cross-origin parent — fall through to opening in a new tab.
            window.open(resp.checkoutUrl, "_blank", "noopener,noreferrer");
            return;
          }
          window.location.href = resp.checkoutUrl;
        } else {
          toast({
            title: "Couldn't start checkout",
            description: "No payment URL was returned. Please try again.",
            variant: "destructive",
          });
        }
      },
      onError: (err: any) => {
        toast({
          title: "Failed to start checkout",
          description: err.message || "Please try again.",
          variant: "destructive"
        });
      }
    });
  };

  // Group cart items by stand
  const itemsByStand = cart?.items.reduce((acc, item) => {
    if (!acc[item.standName]) {
      acc[item.standName] = [];
    }
    acc[item.standName].push(item);
    return acc;
  }, {} as Record<string, typeof cart.items>) || {};

  const uniqueStands = cart?.items
    ? Array.from(new Map(cart.items.map(i => [i.standId, i])).values())
    : [];
  const allStandsAllowPickup = uniqueStands.length > 0 && uniqueStands.every(s => s.pickupEnabled);

  if (isLoadingCart) {
    return (
      <div className="min-h-screen flex flex-col bg-background">
        <Navbar />
        <div className="flex-1 flex items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar />

      <main className="flex-1 container max-w-screen-xl mx-auto px-4 py-8 md:py-12 md:px-8">
        <h1 className="text-4xl font-serif font-bold mb-8">Your Cart</h1>

        {!cart || cart.items.length === 0 ? (
          <div className="text-center py-24 bg-muted/20 rounded-2xl border border-dashed">
            <ShoppingCart className="mx-auto h-12 w-12 text-muted-foreground/50 mb-4" />
            <p className="text-xl text-muted-foreground font-serif mb-6">Your cart is empty</p>
            <Link href="/browse">
              <Button size="lg" className="rounded-full">Browse Marketplace</Button>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
            {/* Cart Items */}
            <div className="lg:col-span-2 space-y-8">
              {Object.entries(itemsByStand).map(([standName, items]) => (
                <div key={standName} className="bg-card border rounded-2xl overflow-hidden shadow-sm">
                  <div className="bg-muted/50 px-6 py-4 border-b flex items-center gap-3">
                    <Store className="h-5 w-5 text-primary" />
                    <h2 className="font-serif font-bold text-lg">{standName}</h2>
                  </div>
                  <div className="divide-y">
                    {items.map((item) => (
                      <div key={item.id} className="p-6 flex flex-col sm:flex-row gap-6 items-start sm:items-center">
                        <div className="h-24 w-24 bg-muted rounded-xl shrink-0 overflow-hidden border">
                          {item.productImageUrl ? (
                            <img src={item.productImageUrl} alt={item.productName} className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full bg-secondary/10 flex items-center justify-center">
                              <span className="text-secondary/40 font-serif text-2xl">{item.productName.charAt(0)}</span>
                            </div>
                          )}
                        </div>
                        <div className="flex-1">
                          <Link href={`/products/${item.productId}`} className="font-bold text-lg hover:text-primary transition-colors">
                            {item.productName}
                          </Link>
                          <p className="text-muted-foreground text-sm">Qty: {item.quantity}</p>
                          <p className="text-muted-foreground text-sm">by {item.kidName}</p>
                        </div>
                        <div className="flex sm:flex-col items-center sm:items-end justify-between w-full sm:w-auto gap-4">
                          <span className="font-bold text-lg">${(item.price * item.quantity).toFixed(2)}</span>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                            onClick={() => handleRemove(item.id)}
                            disabled={removeFromCartMutation.isPending}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {/* Checkout Summary */}
            <div className="lg:col-span-1">
              <Card className="sticky top-24 border-primary/20 shadow-md">
                <CardContent className="p-6">
                  <h3 className="text-xl font-serif font-bold mb-6">Order Summary</h3>

                  <div className="space-y-4 mb-6">
                    <div className="flex justify-between text-muted-foreground">
                      <span>Subtotal ({cart.itemCount} items)</span>
                      <span>${cart.total.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-muted-foreground">
                      <span>Shipping</span>
                      <span className="text-accent-foreground font-medium">Free</span>
                    </div>
                    <Separator />
                    <div className="flex justify-between font-bold text-xl">
                      <span>Total</span>
                      <span>${cart.total.toFixed(2)}</span>
                    </div>
                  </div>

                  <div className="bg-accent/10 border border-accent/20 rounded-xl p-4 mb-6 flex items-start gap-3">
                    <HeartHandshake className="h-5 w-5 text-accent-foreground shrink-0 mt-0.5" />
                    <div>
                      <p className="font-medium text-accent-foreground text-sm mb-1">Giving Back</p>
                      <p className="text-sm text-muted-foreground">
                        Lemonade Corner will donate <span className="font-bold text-foreground">${cart.charityTotal.toFixed(2)}</span> to the kids' chosen charities on their behalf!
                      </p>
                    </div>
                  </div>

                  <form onSubmit={handleCheckout} className="space-y-4">
                    {/* Name & Email — always required */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-2">
                        <Label htmlFor="name">Full Name</Label>
                        <Input
                          id="name"
                          required
                          value={shippingName}
                          onChange={(e) => setShippingName(e.target.value)}
                          placeholder="Jane Doe"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="email">Email Address</Label>
                        <Input
                          id="email"
                          type="email"
                          required
                          value={contactEmail}
                          onChange={(e) => setContactEmail(e.target.value)}
                          placeholder="you@example.com"
                        />
                      </div>
                    </div>

                    {/* Shipping method selector */}
                    <div className="space-y-2">
                      <Label>Delivery Method</Label>
                      <div className="grid grid-cols-2 gap-3">
                        <button
                          type="button"
                          onClick={() => allStandsAllowPickup && setShippingMethod("pickup")}
                          disabled={!allStandsAllowPickup}
                          title={allStandsAllowPickup ? undefined : "Local pickup is not offered by one or more stands in your cart."}
                          className={`flex flex-col items-center gap-2 p-3 rounded-xl border-2 text-sm font-medium transition-colors ${
                            !allStandsAllowPickup
                              ? "border-border text-muted-foreground/50 cursor-not-allowed bg-muted/30"
                              : shippingMethod === "pickup"
                              ? "border-primary bg-primary/5 text-primary"
                              : "border-border text-muted-foreground hover:border-primary/40"
                          }`}
                        >
                          <MapPin className="h-5 w-5" />
                          Free Local Pickup
                        </button>
                        <button
                          type="button"
                          onClick={() => setShippingMethod("shipping")}
                          className={`flex flex-col items-center gap-2 p-3 rounded-xl border-2 text-sm font-medium transition-colors ${
                            shippingMethod === "shipping"
                              ? "border-primary bg-primary/5 text-primary"
                              : "border-border text-muted-foreground hover:border-primary/40"
                          }`}
                        >
                          <Truck className="h-5 w-5" />
                          Shipping
                        </button>
                      </div>
                    </div>

                    {!allStandsAllowPickup && (
                      <div className="flex items-start gap-2 text-xs text-muted-foreground bg-muted/40 border border-border rounded-lg p-3">
                        <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                        <span>Local pickup isn't available because one or more stands in your cart don't offer it.</span>
                      </div>
                    )}

                    {/* Pickup details — only shown when pickup is selected */}
                    {shippingMethod === "pickup" && allStandsAllowPickup && (
                      <div className="space-y-3 pt-1">
                        <p className="font-semibold text-sm text-foreground">Pickup Location{uniqueStands.length > 1 ? "s" : ""}</p>
                        <div className="space-y-2">
                          {uniqueStands.map((s) => (
                            <div key={s.standId} className="rounded-lg border bg-secondary/5 p-3 text-sm">
                              <div className="flex items-center gap-2 font-medium mb-1">
                                <MapPin className="h-4 w-4 text-primary" />
                                {s.standName}
                              </div>
                              <div className="text-muted-foreground leading-relaxed pl-6">
                                {s.pickupStreet && <p>{s.pickupStreet}</p>}
                                <p>
                                  {[s.pickupCity, s.pickupRegion, s.pickupPostalCode].filter(Boolean).join(", ")}
                                </p>
                                <p>{s.pickupCountry === "US" ? "United States" : s.pickupCountry === "CA" ? "Canada" : ""}</p>
                                {s.pickupNotes && (
                                  <p className="mt-2 text-xs italic">{s.pickupNotes}</p>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                        <label className="flex items-start gap-3 rounded-lg border border-primary/30 bg-primary/5 p-3 cursor-pointer">
                          <Checkbox
                            checked={pickupConfirmed}
                            onCheckedChange={(c) => setPickupConfirmed(c === true)}
                            className="mt-0.5"
                          />
                          <span className="text-sm text-foreground">
                            I confirm I am able to pick up my order from the {uniqueStands.length > 1 ? "address(es)" : "address"} listed above.
                          </span>
                        </label>
                      </div>
                    )}

                    {/* Shipping fields — only shown when shipping is selected */}
                    {shippingMethod === "shipping" && (
                      <div className="space-y-3 pt-1">
                        <p className="font-semibold text-sm text-foreground">Shipping Address</p>

                        <div className="space-y-2">
                          <Label htmlFor="street">Street Address</Label>
                          <Input
                            id="street"
                            required
                            value={shippingStreet}
                            onChange={(e) => setShippingStreet(e.target.value)}
                            placeholder="123 Main St"
                            autoComplete="address-line1"
                          />
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="street2">
                            Apt, Suite, Unit <span className="text-muted-foreground font-normal">(optional)</span>
                          </Label>
                          <Input
                            id="street2"
                            value={shippingStreet2}
                            onChange={(e) => setShippingStreet2(e.target.value)}
                            placeholder="Apt 4B"
                            autoComplete="address-line2"
                          />
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="city">City</Label>
                          <Input
                            id="city"
                            required
                            value={shippingCity}
                            onChange={(e) => setShippingCity(e.target.value)}
                            placeholder="Toronto"
                            autoComplete="address-level2"
                          />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="space-y-2">
                            <Label htmlFor="country">Country</Label>
                            <Select
                              value={shippingCountry}
                              onValueChange={(v) => {
                                setShippingCountry(v as "CA" | "US");
                                setShippingProvinceState("");
                              }}
                            >
                              <SelectTrigger id="country">
                                <SelectValue placeholder="Select country" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="CA">Canada</SelectItem>
                                <SelectItem value="US">United States</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="region">{regionLabel}</Label>
                            <Select
                              value={shippingProvinceState}
                              onValueChange={setShippingProvinceState}
                              required
                            >
                              <SelectTrigger id="region">
                                <SelectValue placeholder={`Select ${regionLabel}`} />
                              </SelectTrigger>
                              <SelectContent className="max-h-60 overflow-y-auto">
                                {regionOptions.map(r => (
                                  <SelectItem key={r.code} value={r.code}>{r.name}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="space-y-2">
                            <Label htmlFor="postal">
                              {shippingCountry === "CA" ? "Postal Code" : "ZIP Code"}
                            </Label>
                            <Input
                              id="postal"
                              required
                              value={shippingPostalCode}
                              onChange={(e) => setShippingPostalCode(e.target.value)}
                              placeholder={shippingCountry === "CA" ? "M5V 3A8" : "10001"}
                              autoComplete="postal-code"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="phone">
                              Phone <span className="text-muted-foreground font-normal">(optional)</span>
                            </Label>
                            <Input
                              id="phone"
                              type="tel"
                              value={shippingPhone}
                              onChange={(e) => setShippingPhone(e.target.value)}
                              placeholder="(555) 123-4567"
                              autoComplete="tel"
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    {user ? (
                      <Button
                        type="submit"
                        className="w-full h-14 text-lg rounded-full shadow-md hover-elevate mt-2"
                        disabled={createOrderMutation.isPending}
                      >
                        {createOrderMutation.isPending ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : null}
                        Next Step <ArrowRight className="ml-2 h-5 w-5" />
                      </Button>
                    ) : (
                      <div className="space-y-3">
                        <Button
                          type="button"
                          variant="outline"
                          className="w-full h-12 rounded-full"
                          onClick={() => setLocation("/login")}
                        >
                          Log in to Checkout
                        </Button>
                        <p className="text-center text-xs text-muted-foreground">
                          You must be logged in to place an order
                        </p>
                      </div>
                    )}
                  </form>
                </CardContent>
              </Card>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
