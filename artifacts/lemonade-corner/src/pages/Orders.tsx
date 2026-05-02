import { Link, useLocation } from "wouter";
import { useListOrders, getListOrdersQueryKey, useGetMe } from "@workspace/api-client-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Loader2, Package, Calendar, HeartHandshake, ArrowRight } from "lucide-react";
import { format } from "date-fns";
import { useEffect } from "react";

export default function Orders() {
  const [, setLocation] = useLocation();
  const { data: user, isLoading: isLoadingUser } = useGetMe();
  
  useEffect(() => {
    if (!isLoadingUser && !user) {
      setLocation("/login");
    }
  }, [user, isLoadingUser, setLocation]);

  const { data: orders, isLoading: isLoadingOrders } = useListOrders({
    query: {
      enabled: !!user,
      queryKey: getListOrdersQueryKey()
    }
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-800 hover:bg-yellow-100';
      case 'confirmed': return 'bg-blue-100 text-blue-800 hover:bg-blue-100';
      case 'shipped': return 'bg-purple-100 text-purple-800 hover:bg-purple-100';
      case 'delivered': return 'bg-green-100 text-green-800 hover:bg-green-100';
      case 'cancelled': return 'bg-red-100 text-red-800 hover:bg-red-100';
      default: return 'bg-gray-100 text-gray-800 hover:bg-gray-100';
    }
  };

  if (isLoadingUser || isLoadingOrders) {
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
        <div className="flex justify-between items-end mb-8">
          <div>
            <h1 className="text-4xl font-serif font-bold mb-2">My Orders</h1>
            <p className="text-muted-foreground text-lg">Track your purchases and charity impact.</p>
          </div>
          <Link href="/browse">
            <Button variant="outline" className="hidden sm:flex">Continue Shopping</Button>
          </Link>
        </div>

        {!orders || orders.length === 0 ? (
          <div className="text-center py-24 bg-muted/20 rounded-2xl border border-dashed">
            <Package className="mx-auto h-12 w-12 text-muted-foreground/50 mb-4" />
            <p className="text-xl text-muted-foreground font-serif mb-6">You haven't placed any orders yet.</p>
            <Link href="/browse">
              <Button size="lg" className="rounded-full">Start Shopping</Button>
            </Link>
          </div>
        ) : (
          <div className="space-y-6">
            {orders.map((order) => (
              <Card key={order.id} className="overflow-hidden border shadow-sm">
                <CardHeader className="bg-muted/30 border-b pb-4 pt-5 px-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-3">
                      <CardTitle className="text-lg font-bold">Order #{order.id.toString().padStart(4, '0')}</CardTitle>
                      <Badge className={getStatusColor(order.status)}>
                        {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                      </Badge>
                    </div>
                    <div className="flex items-center text-sm text-muted-foreground">
                      <Calendar className="mr-1.5 h-3.5 w-3.5" />
                      {format(new Date(order.createdAt), "MMMM d, yyyy 'at' h:mm a")}
                    </div>
                  </div>
                  <div className="text-right w-full sm:w-auto flex sm:flex-col justify-between items-center sm:items-end">
                    <span className="font-bold text-xl">${order.total.toFixed(2)}</span>
                    <span className="text-xs font-medium text-accent-foreground bg-accent/20 px-2 py-0.5 rounded mt-1 flex items-center">
                      <HeartHandshake className="mr-1 h-3 w-3" />
                      ${order.charityDonation.toFixed(2)} donated
                    </span>
                  </div>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="divide-y divide-border/50">
                    {order.items.map((item) => (
                      <div key={item.id} className="p-4 px-6 flex justify-between items-center hover:bg-muted/20 transition-colors">
                        <div className="flex items-center gap-4">
                          <div className="h-12 w-12 bg-secondary/10 rounded border flex items-center justify-center shrink-0">
                            <span className="font-serif text-secondary/60">{item.productName.charAt(0)}</span>
                          </div>
                          <div>
                            <p className="font-medium text-foreground">{item.productName}</p>
                            <p className="text-sm text-muted-foreground">
                              {item.quantity}x from {item.standName} (by {item.kidName})
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <span className="font-medium">${(item.price * item.quantity).toFixed(2)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>
      
      <Footer />
    </div>
  );
}
