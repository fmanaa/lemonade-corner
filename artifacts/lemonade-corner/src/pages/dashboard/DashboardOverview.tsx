import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useGetMe, useListKids, useListStands, useListOrders } from "@workspace/api-client-react";
import { Store, Users, DollarSign, HeartHandshake, Package, ArrowRight } from "lucide-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";

export default function DashboardOverview() {
  const { data: user } = useGetMe();
  const { data: kids } = useListKids();
  const { data: stands } = useListStands({
    query: { queryKey: ["/api/stands", "mine"] },
    request: { url: "/api/stands?mine=true" } as any
  });
  const { data: orders } = useListOrders();

  // Calculate stats from seller perspective (orders where user's kids are sellers)
  // Note: For simplicity in this demo, we're assuming the API returns all relevant orders
  const totalRevenue = stands?.reduce((sum, stand) => sum + stand.totalSales, 0) || 0;
  
  // Assuming 10% average charity for display purposes if not directly available from API
  const estimatedCharity = stands?.reduce((sum, stand) => sum + (stand.totalSales * stand.charityPercent / 100), 0) || 0;
  
  const pendingOrders = orders?.filter(o => o.status === 'pending').length || 0;

  return (
    <DashboardLayout>
      <div className="mb-8">
        <h1 className="text-3xl font-serif font-bold text-foreground">Welcome back, {user?.name}</h1>
        <p className="text-muted-foreground mt-1">Here's what's happening with your kids' stands today.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <Card className="bg-white border-border shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Earnings</CardTitle>
            <DollarSign className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold font-serif">${totalRevenue.toFixed(2)}</div>
            <p className="text-xs text-muted-foreground mt-1">Across all stands</p>
          </CardContent>
        </Card>
        
        <Card className="bg-white border-border shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Charity Impact</CardTitle>
            <HeartHandshake className="h-4 w-4 text-accent-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold font-serif text-accent-foreground">${estimatedCharity.toFixed(2)}</div>
            <p className="text-xs text-muted-foreground mt-1">Donated to good causes</p>
          </CardContent>
        </Card>

        <Card className="bg-white border-border shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Active Stands</CardTitle>
            <Store className="h-4 w-4 text-secondary" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold font-serif">{stands?.length || 0}</div>
            <p className="text-xs text-muted-foreground mt-1">Managed by {kids?.length || 0} kids</p>
          </CardContent>
        </Card>

        <Card className="bg-white border-border shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Pending Orders</CardTitle>
            <Package className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold font-serif">{pendingOrders}</div>
            <p className="text-xs text-muted-foreground mt-1">Need to be fulfilled</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="font-serif">Your Kids' Stands</CardTitle>
            <Link href="/dashboard/stands">
              <Button variant="ghost" size="sm" className="text-muted-foreground">View All</Button>
            </Link>
          </CardHeader>
          <CardContent>
            {stands && stands.length > 0 ? (
              <div className="space-y-4">
                {stands.slice(0, 4).map(stand => (
                  <div key={stand.id} className="flex items-center justify-between p-3 rounded-lg border bg-muted/20">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-full bg-primary/20 text-primary flex items-center justify-center font-bold font-serif shrink-0">
                        {stand.name.charAt(0)}
                      </div>
                      <div>
                        <p className="font-medium">{stand.name}</p>
                        <p className="text-xs text-muted-foreground">by {stand.kidName}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-bold">${stand.totalSales.toFixed(2)}</p>
                      <p className="text-xs text-muted-foreground">{stand.productCount} items</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <Store className="mx-auto h-8 w-8 text-muted-foreground/40 mb-3" />
                <p className="text-muted-foreground mb-4">You haven't set up any stands yet.</p>
                <Link href="/dashboard/stands">
                  <Button size="sm">Create a Stand</Button>
                </Link>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="space-y-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="font-serif">Kids</CardTitle>
              <Link href="/dashboard/kids">
                <Button variant="ghost" size="sm" className="text-muted-foreground">Manage</Button>
              </Link>
            </CardHeader>
            <CardContent>
              {kids && kids.length > 0 ? (
                <div className="flex flex-wrap gap-4">
                  {kids.map(kid => (
                    <div key={kid.id} className="flex flex-col items-center p-4 bg-muted/20 rounded-xl border w-24 text-center">
                      <div className="h-12 w-12 rounded-full bg-secondary/20 text-secondary-foreground flex items-center justify-center font-bold text-xl mb-2">
                        {kid.name.charAt(0)}
                      </div>
                      <p className="font-medium text-sm w-full truncate">{kid.name}</p>
                      <p className="text-xs text-muted-foreground">Age {kid.age}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-6">
                  <p className="text-muted-foreground mb-4">Add your kids to get started.</p>
                  <Link href="/dashboard/kids">
                    <Button size="sm" variant="outline">Add Kid</Button>
                  </Link>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="bg-primary/5 border-primary/20">
            <CardContent className="p-6 flex items-center justify-between">
              <div>
                <h3 className="font-serif font-bold text-lg mb-1">Ready to add new products?</h3>
                <p className="text-sm text-muted-foreground">Help your kids list their latest creations.</p>
              </div>
              <Link href="/dashboard/products">
                <Button className="rounded-full shadow-sm hover-elevate">
                  Add Item <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}
