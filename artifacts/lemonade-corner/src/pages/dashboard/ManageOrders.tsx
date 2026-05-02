import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { useListOrders, getListOrdersQueryKey, useUpdateOrderStatus, useListStands } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Package, Calendar, Store } from "lucide-react";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

export default function ManageOrders() {
  const { data: stands } = useListStands();
  
  // NOTE: In a real app, there would be a specific endpoint for "Orders received as a seller".
  // For this prototype, we're using the standard list orders and filtering client-side
  // to show orders that contain items from this parent's stands.
  const { data: allOrders, isLoading } = useListOrders();
  const updateStatusMutation = useUpdateOrderStatus();
  
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [filterStatus, setFilterStatus] = useState<string>("all");

  const handleStatusUpdate = (orderId: number, newStatus: any) => {
    updateStatusMutation.mutate({
      orderId,
      data: { status: newStatus }
    }, {
      onSuccess: () => {
        toast({ title: "Order status updated" });
        queryClient.invalidateQueries({ queryKey: getListOrdersQueryKey() });
      }
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'confirmed': return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'shipped': return 'bg-purple-100 text-purple-800 border-purple-200';
      case 'delivered': return 'bg-green-100 text-green-800 border-green-200';
      case 'cancelled': return 'bg-red-100 text-red-800 border-red-200';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  // Filter orders to only those containing items from stands owned by this user
  const standNames = stands?.map(s => s.name) || [];
  const relevantOrders = allOrders?.filter(order => 
    order.items.some(item => standNames.includes(item.standName))
  ) || [];

  const filteredOrders = filterStatus === "all" 
    ? relevantOrders 
    : relevantOrders.filter(o => o.status === filterStatus);

  return (
    <DashboardLayout>
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-serif font-bold text-foreground">Manage Orders</h1>
          <p className="text-muted-foreground mt-1">Fulfill orders from customers across all your stands.</p>
        </div>
        
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="w-full sm:w-[200px] bg-white">
            <SelectValue placeholder="Filter by Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Orders</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="confirmed">Confirmed</SelectItem>
            <SelectItem value="shipped">Shipped</SelectItem>
            <SelectItem value="delivered">Delivered</SelectItem>
            <SelectItem value="cancelled">Cancelled</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="py-20 flex justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
      ) : filteredOrders.length > 0 ? (
        <div className="space-y-6">
          {filteredOrders.map((order) => {
            // Only show items in this order that belong to the user's stands
            const myItems = order.items.filter(item => standNames.includes(item.standName));
            const myTotal = myItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);

            return (
              <Card key={order.id} className="overflow-hidden border shadow-sm">
                <CardHeader className="bg-muted/30 border-b pb-4 pt-5 px-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-3">
                      <CardTitle className="text-lg font-bold">Order #{order.id.toString().padStart(4, '0')}</CardTitle>
                      <Badge variant="outline" className={getStatusColor(order.status)}>
                        {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                      </Badge>
                    </div>
                    <div className="flex items-center text-sm text-muted-foreground">
                      <Calendar className="mr-1.5 h-3.5 w-3.5" />
                      {format(new Date(order.createdAt), "MMM d, yyyy 'at' h:mm a")}
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-3 w-full sm:w-auto">
                    <Select 
                      defaultValue={order.status} 
                      onValueChange={(val) => handleStatusUpdate(order.id, val)}
                      disabled={updateStatusMutation.isPending}
                    >
                      <SelectTrigger className="w-full sm:w-[140px] bg-white h-9">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="pending">Pending</SelectItem>
                        <SelectItem value="confirmed">Confirmed</SelectItem>
                        <SelectItem value="shipped">Shipped</SelectItem>
                        <SelectItem value="delivered">Delivered</SelectItem>
                        <SelectItem value="cancelled">Cancelled</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="p-4 px-6 bg-accent/5 border-b flex items-center justify-between">
                    <span className="text-sm font-medium text-muted-foreground">Items to Fulfill ({myItems.length})</span>
                    <span className="font-bold text-lg text-foreground">${myTotal.toFixed(2)}</span>
                  </div>
                  <div className="divide-y divide-border/50">
                    {myItems.map((item) => (
                      <div key={item.id} className="p-4 px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-muted/20 transition-colors">
                        <div className="flex items-start gap-4">
                          <div className="h-12 w-12 bg-secondary/10 rounded border flex items-center justify-center shrink-0 mt-1 sm:mt-0">
                            <span className="font-serif text-secondary/60">{item.productName.charAt(0)}</span>
                          </div>
                          <div>
                            <p className="font-bold text-foreground text-lg">{item.quantity}x {item.productName}</p>
                            <div className="flex items-center text-sm text-muted-foreground gap-1.5 mt-1">
                              <Store className="h-3.5 w-3.5" />
                              <span>{item.standName}</span>
                              <span className="text-border mx-1">•</span>
                              <span>by {item.kidName}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      ) : (
        <Card className="border-dashed bg-muted/20">
          <CardContent className="flex flex-col items-center justify-center py-20 text-center">
            <Package className="h-16 w-16 text-muted-foreground/40 mb-4" />
            <h3 className="text-xl font-serif font-bold mb-2">No orders to fulfill</h3>
            <p className="text-muted-foreground max-w-md">
              {filterStatus !== "all" 
                ? `You don't have any orders with status: ${filterStatus}.` 
                : "When customers buy your kids' items, the orders will appear here."}
            </p>
          </CardContent>
        </Card>
      )}
    </DashboardLayout>
  );
}
