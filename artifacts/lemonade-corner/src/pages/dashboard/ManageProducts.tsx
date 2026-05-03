import { useState, useRef } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { useListProducts, useListStands, useCreateProduct, useUpdateProduct, useDeleteProduct } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Plus, Pencil, Trash2, Loader2, Package, Search, Upload, X } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { Link, useSearch } from "wouter";

function ImagePickerField({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => onChange(reader.result as string);
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const isDataUrl = value?.startsWith("data:");

  return (
    <div className="space-y-1.5">
      {isDataUrl ? (
        <div className="flex items-center gap-3 p-2 border rounded-md bg-muted/20">
          <img src={value} alt="preview" className="h-12 w-12 object-cover rounded border shrink-0" />
          <span className="text-xs text-muted-foreground truncate flex-1">Local image selected</span>
          <button type="button" onClick={() => onChange("")} className="text-muted-foreground hover:text-destructive shrink-0">
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <Input
          placeholder="https://..."
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
      <div className="flex items-center gap-2">
        <div className="flex-1 border-t border-border/40" />
        <span className="text-[11px] text-muted-foreground">or</span>
        <div className="flex-1 border-t border-border/40" />
      </div>
      <button
        type="button"
        onClick={() => fileRef.current?.click()}
        className="w-full flex items-center justify-center gap-2 text-xs text-muted-foreground border border-dashed rounded-md py-2 hover:bg-muted/30 transition-colors"
      >
        <Upload className="h-3.5 w-3.5" />
        Upload from device
      </button>
      <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleFile} />
    </div>
  );
}

const productSchema = z.object({
  standId: z.coerce.number().min(1, "Please select a stand"),
  name: z.string().min(3, "Product name must be at least 3 characters"),
  description: z.string().min(10, "Please provide a short description"),
  price: z.coerce.number().min(0.5, "Price must be at least $0.50").max(25, "Maximum price is $25.00"),
  category: z.string().min(2, "Category is required"),
  stock: z.coerce.number().min(1, "Must have at least 1 in stock"),
  imageUrl: z.string().optional().refine(
    (v) => !v || v === "" || v.startsWith("data:") || /^https?:\/\/.+/.test(v),
    { message: "Must be a valid URL or uploaded image" }
  ).or(z.literal("")),
});

const CATEGORIES = [
  "Art & Drawings",
  "Jewelry & Bracelets",
  "Baked Goods",
  "Crafts & Decor",
  "Toys & Games",
  "Services",
  "Other"
];

export default function ManageProducts() {
  const searchString = useSearch();
  const searchParams = new URLSearchParams(searchString);
  const defaultStandId = searchParams.get("standId");
  
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStand, setFilterStand] = useState<string>(defaultStandId || "all");

  const { data: stands, isLoading: isLoadingStands } = useListStands({ mine: true });
  
  const { data: products, isLoading: isLoadingProducts } = useListProducts(
    {
      mine: true,
      ...(searchTerm ? { search: searchTerm } : {}),
      ...(filterStand && filterStand !== "all" ? { standId: parseInt(filterStand) } : {}),
    },
    {
      query: {
        queryKey: ["products", "manage", searchTerm, filterStand],
      },
    }
  );
  
  const createProductMutation = useCreateProduct();
  const updateProductMutation = useUpdateProduct();
  const deleteProductMutation = useDeleteProduct();
  
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<number | null>(null);

  const createForm = useForm<z.infer<typeof productSchema>>({
    resolver: zodResolver(productSchema),
    defaultValues: { 
      standId: defaultStandId ? parseInt(defaultStandId) : undefined, 
      name: "", 
      description: "", 
      price: 5, 
      category: CATEGORIES[0],
      stock: 10,
      imageUrl: "" 
    }
  });

  const editForm = useForm<z.infer<typeof productSchema>>({
    resolver: zodResolver(productSchema)
  });

  const onSubmitCreate = (values: z.infer<typeof productSchema>) => {
    createProductMutation.mutate({ 
      data: {
        standId: values.standId,
        name: values.name,
        description: values.description,
        price: values.price,
        category: values.category,
        stock: values.stock,
        imageUrl: values.imageUrl || null
      } 
    }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["products"] });
        queryClient.invalidateQueries({ queryKey: ["/api/stands"] });
        setIsCreateOpen(false);
        createForm.reset();
        toast({ title: "Product added successfully!" });
      }
    });
  };

  const onSubmitEdit = (values: z.infer<typeof productSchema>) => {
    if (!editingProduct) return;
    updateProductMutation.mutate({ 
      productId: editingProduct,
      data: {
        name: values.name,
        description: values.description,
        price: values.price,
        category: values.category,
        stock: values.stock,
        imageUrl: values.imageUrl || null
      } 
    }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["products"] });
        setEditingProduct(null);
        toast({ title: "Product updated successfully!" });
      }
    });
  };

  const handleDelete = (productId: number) => {
    deleteProductMutation.mutate({ productId }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["products"] });
        queryClient.invalidateQueries({ queryKey: ["/api/stands"] });
        toast({ title: "Product deleted." });
      }
    });
  };

  const openEditModal = (product: any) => {
    editForm.reset({
      standId: product.standId,
      name: product.name,
      description: product.description,
      price: product.price,
      category: product.category,
      stock: product.stock,
      imageUrl: product.imageUrl || ""
    });
    setEditingProduct(product.id);
  };

  const hasStands = stands && stands.length > 0;

  return (
    <DashboardLayout>
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-serif font-bold text-foreground">Manage Products</h1>
          <p className="text-muted-foreground mt-1">Add items for sale. Remember: max price is $25!</p>
        </div>
        
        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogTrigger asChild>
            <Button className="hover-elevate" disabled={!hasStands || isLoadingStands}>
              <Plus className="mr-2 h-4 w-4" /> Add Product
            </Button>
          </DialogTrigger>
          <DialogContent className="max-h-[90vh] overflow-y-auto max-w-2xl">
            <DialogHeader>
              <DialogTitle className="font-serif text-2xl">Add New Product</DialogTitle>
            </DialogHeader>
            <Form {...createForm}>
              <form onSubmit={createForm.handleSubmit(onSubmitCreate)} className="space-y-4 pt-4">
                <FormField control={createForm.control} name="standId" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Which Stand?</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value?.toString()}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select a stand" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {stands?.map(stand => (
                          <SelectItem key={stand.id} value={stand.id.toString()}>{stand.name} ({stand.kidName})</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField control={createForm.control} name="name" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Product Name</FormLabel>
                      <FormControl><Input placeholder="Friendship Bracelet" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={createForm.control} name="category" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Category</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select category" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {CATEGORIES.map(cat => (
                            <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )} />
                </div>
                
                <FormField control={createForm.control} name="description" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl><Textarea placeholder="Handwoven with colorful beads..." rows={3} {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-primary/10 rounded-lg border border-primary/20">
                  <FormField control={createForm.control} name="price" render={({ field }) => (
                    <FormItem>
                      <FormLabel className="flex justify-between">
                        Price 
                        <span className="text-primary font-bold text-xs uppercase tracking-wider">MAX $25</span>
                      </FormLabel>
                      <FormControl>
                        <div className="relative">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>
                          <Input type="number" step="0.50" min="0.5" max="25" className="pl-7" {...field} />
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={createForm.control} name="stock" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Quantity Available</FormLabel>
                      <FormControl><Input type="number" min="1" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                </div>

                <FormField control={createForm.control} name="imageUrl" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Product Image (Optional)</FormLabel>
                    <FormControl>
                      <ImagePickerField value={field.value ?? ""} onChange={field.onChange} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )} />

                <div className="flex justify-end pt-4">
                  <Button type="submit" disabled={createProductMutation.isPending}>
                    {createProductMutation.isPending ? "Adding..." : "Add Product"}
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      {!hasStands && !isLoadingStands && (
        <div className="bg-primary/10 border border-primary/20 rounded-lg p-4 mb-6 flex items-center justify-between">
          <div>
            <p className="font-bold text-primary-foreground">You need to create a stand first!</p>
            <p className="text-sm text-primary-foreground/80">Products must belong to a specific stand.</p>
          </div>
          <Link href="/dashboard/stands">
            <Button size="sm" variant="secondary">Go to Stands</Button>
          </Link>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4 mb-6">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="Search products..." 
            className="pl-9 bg-white"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <Select value={filterStand} onValueChange={setFilterStand}>
          <SelectTrigger className="w-full sm:w-[250px] bg-white">
            <SelectValue placeholder="Filter by Stand" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Stands</SelectItem>
            {stands?.map(stand => (
              <SelectItem key={stand.id} value={stand.id.toString()}>{stand.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Edit Dialog */}
      <Dialog open={!!editingProduct} onOpenChange={(open) => !open && setEditingProduct(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto max-w-2xl">
          <DialogHeader>
            <DialogTitle className="font-serif text-2xl">Edit Product</DialogTitle>
          </DialogHeader>
          <Form {...editForm}>
            <form onSubmit={editForm.handleSubmit(onSubmitEdit)} className="space-y-4 pt-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField control={editForm.control} name="name" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Product Name</FormLabel>
                    <FormControl><Input {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={editForm.control} name="category" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Category</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select category" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {CATEGORIES.map(cat => (
                          <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />
              </div>
              
              <FormField control={editForm.control} name="description" render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl><Textarea rows={3} {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-primary/10 rounded-lg border border-primary/20">
                <FormField control={editForm.control} name="price" render={({ field }) => (
                  <FormItem>
                    <FormLabel className="flex justify-between">
                      Price 
                      <span className="text-primary font-bold text-xs uppercase tracking-wider">MAX $25</span>
                    </FormLabel>
                    <FormControl>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>
                        <Input type="number" step="0.50" min="0.5" max="25" className="pl-7" {...field} />
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={editForm.control} name="stock" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Quantity Available</FormLabel>
                    <FormControl><Input type="number" min="0" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
              </div>

              <FormField control={editForm.control} name="imageUrl" render={({ field }) => (
                <FormItem>
                  <FormLabel>Product Image (Optional)</FormLabel>
                  <FormControl>
                    <ImagePickerField value={field.value ?? ""} onChange={field.onChange} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )} />

              <div className="flex justify-end pt-4">
                <Button type="submit" disabled={updateProductMutation.isPending}>
                  {updateProductMutation.isPending ? "Saving..." : "Save Changes"}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {isLoadingProducts ? (
        <div className="py-20 flex justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
      ) : products && products.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {products.map((product) => (
            <Card key={product.id} className="overflow-hidden border-border/60 flex flex-row">
              <div className="w-32 bg-muted shrink-0 relative border-r">
                {product.imageUrl ? (
                   <img src={product.imageUrl} alt={product.name} className="w-full h-full object-cover" />
                ) : (
                   <div className="w-full h-full bg-secondary/10 flex items-center justify-center">
                      <span className="text-secondary/40 font-serif text-3xl">{product.name.charAt(0)}</span>
                   </div>
                )}
                {product.stock <= 0 && (
                  <div className="absolute inset-0 bg-background/80 flex items-center justify-center">
                    <span className="text-xs font-bold uppercase tracking-wider text-foreground">Sold Out</span>
                  </div>
                )}
              </div>
              <div className="flex flex-col flex-1 p-4">
                <div className="flex justify-between items-start mb-1">
                  <h3 className="font-serif font-bold line-clamp-1 flex-1">{product.name}</h3>
                  <span className="font-bold text-primary shrink-0 ml-2">${product.price.toFixed(2)}</span>
                </div>
                <p className="text-xs text-muted-foreground mb-2 line-clamp-1">{product.standName}</p>
                <p className="text-xs text-foreground/80 mb-3 flex-1 line-clamp-2">{product.description}</p>
                
                <div className="flex justify-between items-end mt-auto">
                  <span className="text-xs font-medium text-muted-foreground">
                    Stock: {product.stock}
                  </span>
                  <div className="flex gap-1">
                    <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => openEditModal(product)}>
                      <Pencil className="h-3 w-3" />
                    </Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:bg-destructive/10">
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete {product.name}?</AlertDialogTitle>
                          <AlertDialogDescription>
                            This will permanently delete this product from the stand.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction 
                            onClick={() => handleDelete(product.id)}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                          >
                            Delete
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="border-dashed bg-muted/20">
          <CardContent className="flex flex-col items-center justify-center py-20 text-center">
            <Package className="h-16 w-16 text-muted-foreground/40 mb-4" />
            <h3 className="text-xl font-serif font-bold mb-2">No products found</h3>
            <p className="text-muted-foreground mb-6 max-w-md">
              {searchTerm || (filterStand && filterStand !== "all") 
                ? "Try adjusting your filters." 
                : "Help your kid list their first creation!"}
            </p>
            {hasStands && (
               <Button onClick={() => setIsCreateOpen(true)} className="hover-elevate">
                 <Plus className="mr-2 h-4 w-4" /> Add Product
               </Button>
            )}
          </CardContent>
        </Card>
      )}
    </DashboardLayout>
  );
}
