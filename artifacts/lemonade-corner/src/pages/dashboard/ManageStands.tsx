import { useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { useListStands, useListKids, useCreateStand, useUpdateStand, useDeleteStand } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Plus, Pencil, Trash2, Loader2, Store, HeartHandshake } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { Link } from "wouter";

const standSchema = z.object({
  kidId: z.coerce.number().min(1, "Please select a kid"),
  name: z.string().min(3, "Stand name must be at least 3 characters"),
  description: z.string().min(10, "Please provide a short description"),
  charityName: z.string().min(2, "Charity name is required"),
  charityPercent: z.coerce.number().min(1).max(100),
  bannerUrl: z.string().url("Must be a valid URL").optional().or(z.literal("")),
  logoUrl: z.string().url("Must be a valid URL").optional().or(z.literal("")),
});

export default function ManageStands() {
  const { data: stands, isLoading: isLoadingStands } = useListStands();
  const { data: kids, isLoading: isLoadingKids } = useListKids();
  
  const createStandMutation = useCreateStand();
  const updateStandMutation = useUpdateStand();
  const deleteStandMutation = useDeleteStand();
  
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingStand, setEditingStand] = useState<number | null>(null);

  const createForm = useForm<z.infer<typeof standSchema>>({
    resolver: zodResolver(standSchema),
    defaultValues: { name: "", description: "", charityName: "", charityPercent: 10, bannerUrl: "", logoUrl: "" }
  });

  const editForm = useForm<z.infer<typeof standSchema>>({
    resolver: zodResolver(standSchema)
  });

  const onSubmitCreate = (values: z.infer<typeof standSchema>) => {
    createStandMutation.mutate({ 
      data: {
        kidId: values.kidId,
        name: values.name,
        description: values.description,
        charityName: values.charityName,
        charityPercent: values.charityPercent,
        bannerUrl: values.bannerUrl || null,
        logoUrl: values.logoUrl || null
      } 
    }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["/api/stands"] });
        setIsCreateOpen(false);
        createForm.reset();
        toast({ title: "Stand created successfully!" });
      }
    });
  };

  const onSubmitEdit = (values: z.infer<typeof standSchema>) => {
    if (!editingStand) return;
    updateStandMutation.mutate({ 
      standId: editingStand,
      data: {
        name: values.name,
        description: values.description,
        charityName: values.charityName,
        charityPercent: values.charityPercent,
        bannerUrl: values.bannerUrl || null,
        logoUrl: values.logoUrl || null
      } 
    }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["/api/stands"] });
        setEditingStand(null);
        toast({ title: "Stand updated successfully!" });
      }
    });
  };

  const handleDelete = (standId: number) => {
    deleteStandMutation.mutate({ standId }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["/api/stands"] });
        toast({ title: "Stand deleted." });
      }
    });
  };

  const openEditModal = (stand: any) => {
    editForm.reset({
      kidId: stand.kidId, // Cannot be changed typically, but needed for schema
      name: stand.name,
      description: stand.description,
      charityName: stand.charityName,
      charityPercent: stand.charityPercent,
      bannerUrl: stand.bannerUrl || "",
      logoUrl: stand.logoUrl || ""
    });
    setEditingStand(stand.id);
  };

  const hasKids = kids && kids.length > 0;

  return (
    <DashboardLayout>
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-serif font-bold text-foreground">Manage Stands</h1>
          <p className="text-muted-foreground mt-1">Set up and manage shops for your kids.</p>
        </div>
        
        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogTrigger asChild>
            <Button className="hover-elevate" disabled={!hasKids || isLoadingKids}>
              <Plus className="mr-2 h-4 w-4" /> Create Stand
            </Button>
          </DialogTrigger>
          <DialogContent className="max-h-[90vh] overflow-y-auto max-w-2xl">
            <DialogHeader>
              <DialogTitle className="font-serif text-2xl">Create a New Stand</DialogTitle>
            </DialogHeader>
            <Form {...createForm}>
              <form onSubmit={createForm.handleSubmit(onSubmitCreate)} className="space-y-4 pt-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField control={createForm.control} name="kidId" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Which Kid is the Boss?</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value?.toString()}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select a kid" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {kids?.map(kid => (
                            <SelectItem key={kid.id} value={kid.id.toString()}>{kid.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={createForm.control} name="name" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Stand Name</FormLabel>
                      <FormControl><Input placeholder="Leo's Bracelets" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                </div>
                
                <FormField control={createForm.control} name="description" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl><Textarea placeholder="Welcome to my stand! I make..." rows={3} {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-accent/10 rounded-lg border border-accent/20">
                  <div className="md:col-span-2">
                    <h3 className="font-serif font-bold text-accent-foreground flex items-center gap-2">
                      <HeartHandshake className="h-4 w-4" /> Charity Partner
                    </h3>
                  </div>
                  <FormField control={createForm.control} name="charityName" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Charity Name</FormLabel>
                      <FormControl><Input placeholder="Local Animal Shelter" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={createForm.control} name="charityPercent" render={({ field }) => (
                    <FormItem>
                      <FormLabel>% of Sales to Donate</FormLabel>
                      <FormControl><Input type="number" min="1" max="100" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField control={createForm.control} name="logoUrl" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Logo Image URL (Optional)</FormLabel>
                      <FormControl><Input placeholder="https://..." {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={createForm.control} name="bannerUrl" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Banner Image URL (Optional)</FormLabel>
                      <FormControl><Input placeholder="https://..." {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                </div>

                <div className="flex justify-end pt-4">
                  <Button type="submit" disabled={createStandMutation.isPending}>
                    {createStandMutation.isPending ? "Creating..." : "Create Stand"}
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      {!hasKids && !isLoadingKids && (
        <div className="bg-primary/10 border border-primary/20 rounded-lg p-4 mb-6 flex items-center justify-between">
          <div>
            <p className="font-bold text-primary-foreground">You need to add a kid first!</p>
            <p className="text-sm text-primary-foreground/80">Stands must be assigned to a child profile.</p>
          </div>
          <Link href="/dashboard/kids">
            <Button size="sm" variant="secondary">Go to Kids</Button>
          </Link>
        </div>
      )}

      {/* Edit Dialog */}
      <Dialog open={!!editingStand} onOpenChange={(open) => !open && setEditingStand(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto max-w-2xl">
          <DialogHeader>
            <DialogTitle className="font-serif text-2xl">Edit Stand</DialogTitle>
          </DialogHeader>
          <Form {...editForm}>
            <form onSubmit={editForm.handleSubmit(onSubmitEdit)} className="space-y-4 pt-4">
              <FormField control={editForm.control} name="name" render={({ field }) => (
                <FormItem>
                  <FormLabel>Stand Name</FormLabel>
                  <FormControl><Input {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              
              <FormField control={editForm.control} name="description" render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl><Textarea rows={3} {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-accent/10 rounded-lg border border-accent/20">
                <div className="md:col-span-2">
                  <h3 className="font-serif font-bold text-accent-foreground flex items-center gap-2">
                    <HeartHandshake className="h-4 w-4" /> Charity Partner
                  </h3>
                </div>
                <FormField control={editForm.control} name="charityName" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Charity Name</FormLabel>
                    <FormControl><Input {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={editForm.control} name="charityPercent" render={({ field }) => (
                  <FormItem>
                    <FormLabel>% of Sales to Donate</FormLabel>
                    <FormControl><Input type="number" min="1" max="100" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField control={editForm.control} name="logoUrl" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Logo Image URL (Optional)</FormLabel>
                    <FormControl><Input {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={editForm.control} name="bannerUrl" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Banner Image URL (Optional)</FormLabel>
                    <FormControl><Input {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
              </div>

              <div className="flex justify-end pt-4">
                <Button type="submit" disabled={updateStandMutation.isPending}>
                  {updateStandMutation.isPending ? "Saving..." : "Save Changes"}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {isLoadingStands ? (
        <div className="py-20 flex justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
      ) : stands && stands.length > 0 ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {stands.map((stand) => (
            <Card key={stand.id} className="overflow-hidden border-border/60 flex flex-col">
              <div className="h-24 bg-muted relative">
                {stand.bannerUrl ? (
                   <img src={stand.bannerUrl} alt={stand.name} className="w-full h-full object-cover" />
                ) : (
                   <div className="w-full h-full bg-secondary/20 flex items-center justify-center">
                      <Store className="h-8 w-8 text-secondary/30" />
                   </div>
                )}
              </div>
              <CardContent className="p-6 relative pt-8 flex-1">
                <div className="absolute -top-8 left-6 h-14 w-14 rounded-full border-4 border-background bg-primary/10 flex items-center justify-center overflow-hidden">
                  {stand.logoUrl ? (
                    <img src={stand.logoUrl} alt={stand.name} className="w-full h-full object-cover" />
                  ) : (
                    <span className="font-serif font-bold text-xl text-primary">{stand.name.charAt(0)}</span>
                  )}
                </div>
                
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="font-serif text-xl font-bold">{stand.name}</h3>
                    <p className="text-sm text-muted-foreground mb-3">by {stand.kidName}</p>
                  </div>
                  <Link href={`/stands/${stand.id}`}>
                    <Button variant="link" size="sm" className="px-0">View Public Page</Button>
                  </Link>
                </div>
                
                <p className="text-sm text-foreground/80 mb-4 line-clamp-2">{stand.description}</p>
                
                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div className="bg-muted/30 p-3 rounded-lg border">
                    <p className="text-xs text-muted-foreground">Total Sales</p>
                    <p className="font-bold text-lg">${stand.totalSales.toFixed(2)}</p>
                  </div>
                  <div className="bg-muted/30 p-3 rounded-lg border">
                    <p className="text-xs text-muted-foreground">Products</p>
                    <p className="font-bold text-lg">{stand.productCount}</p>
                  </div>
                </div>
                
                <div className="flex items-center text-xs font-medium text-accent-foreground bg-accent/10 px-3 py-2 rounded-md border border-accent/20">
                  <HeartHandshake className="h-3.5 w-3.5 mr-2" />
                  Donating {stand.charityPercent}% to {stand.charityName}
                </div>
              </CardContent>
              <CardFooter className="bg-muted/10 border-t p-4 flex justify-between">
                <Link href={`/dashboard/products?standId=${stand.id}`}>
                  <Button variant="outline" size="sm">Manage Products</Button>
                </Link>
                <div className="flex gap-2">
                  <Button variant="ghost" size="sm" onClick={() => openEditModal(stand)}>
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button variant="ghost" size="sm" className="text-destructive hover:bg-destructive/10 hover:text-destructive">
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Delete {stand.name}?</AlertDialogTitle>
                        <AlertDialogDescription>
                          This will permanently delete the stand and ALL its products. This action cannot be undone.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction 
                          onClick={() => handleDelete(stand.id)}
                          className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        >
                          Delete
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </CardFooter>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="border-dashed bg-muted/20">
          <CardContent className="flex flex-col items-center justify-center py-20 text-center">
            <Store className="h-16 w-16 text-muted-foreground/40 mb-4" />
            <h3 className="text-xl font-serif font-bold mb-2">No stands created yet</h3>
            <p className="text-muted-foreground mb-6 max-w-md">
              A stand is where your kid will list their products. Each kid can have multiple stands!
            </p>
            <Button onClick={() => setIsCreateOpen(true)} className="hover-elevate" disabled={!hasKids}>
              <Plus className="mr-2 h-4 w-4" /> Create First Stand
            </Button>
          </CardContent>
        </Card>
      )}
    </DashboardLayout>
  );
}
