import { useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { useListKids, useCreateKid, useUpdateKid, useDeleteKid } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Plus, Pencil, Trash2, Loader2, UserRound } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { AvatarBuilder } from "@/components/ui/AvatarBuilder";

const kidSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters."),
  age: z.coerce.number().min(4, "Age must be at least 4").max(18, "Age must be under 18"),
  avatarUrl: z.string().optional(),
});

export default function ManageKids() {
  const { data: kids, isLoading } = useListKids();
  const createKidMutation = useCreateKid();
  const updateKidMutation = useUpdateKid();
  const deleteKidMutation = useDeleteKid();
  
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingKid, setEditingKid] = useState<number | null>(null);

  const createForm = useForm<z.infer<typeof kidSchema>>({
    resolver: zodResolver(kidSchema),
    defaultValues: { name: "", age: 8, avatarUrl: "" }
  });

  const editForm = useForm<z.infer<typeof kidSchema>>({
    resolver: zodResolver(kidSchema)
  });

  const onSubmitCreate = (values: z.infer<typeof kidSchema>) => {
    createKidMutation.mutate({ 
      data: {
        name: values.name,
        age: values.age,
        avatarUrl: values.avatarUrl || null
      } 
    }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["/api/kids"] });
        setIsCreateOpen(false);
        createForm.reset();
        toast({ title: "Kid profile created!" });
      }
    });
  };

  const onSubmitEdit = (values: z.infer<typeof kidSchema>) => {
    if (!editingKid) return;
    updateKidMutation.mutate({ 
      kidId: editingKid,
      data: {
        name: values.name,
        age: values.age,
        avatarUrl: values.avatarUrl || null
      } 
    }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["/api/kids"] });
        setEditingKid(null);
        toast({ title: "Kid profile updated!" });
      }
    });
  };

  const handleDelete = (kidId: number) => {
    deleteKidMutation.mutate({ kidId }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["/api/kids"] });
        toast({ title: "Kid profile deleted." });
      }
    });
  };

  const openEditModal = (kid: any) => {
    editForm.reset({
      name: kid.name,
      age: kid.age,
      avatarUrl: kid.avatarUrl || ""
    });
    setEditingKid(kid.id);
  };

  return (
    <DashboardLayout>
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-serif font-bold text-foreground">Manage Kids</h1>
          <p className="text-muted-foreground mt-1">Create profiles for your children so they can start selling.</p>
        </div>
        
        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogTrigger asChild>
            <Button className="hover-elevate">
              <Plus className="mr-2 h-4 w-4" /> Add Kid
            </Button>
          </DialogTrigger>
          <DialogContent className="max-h-[90vh] flex flex-col">
            <DialogHeader>
              <DialogTitle className="font-serif text-2xl">Add a Kid Profile</DialogTitle>
            </DialogHeader>
            <Form {...createForm}>
              <form onSubmit={createForm.handleSubmit(onSubmitCreate)} className="space-y-4 pt-4 overflow-y-auto flex-1 pr-1">
                <FormField control={createForm.control} name="name" render={({ field }) => (
                  <FormItem>
                    <FormLabel>First Name</FormLabel>
                    <FormControl><Input placeholder="Leo" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={createForm.control} name="age" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Age</FormLabel>
                    <FormControl><Input type="number" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={createForm.control} name="avatarUrl" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Avatar</FormLabel>
                    <FormControl>
                      <AvatarBuilder value={field.value ?? ""} onChange={field.onChange} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <div className="flex justify-end pt-4">
                  <Button type="submit" disabled={createKidMutation.isPending}>
                    {createKidMutation.isPending ? "Adding..." : "Add Kid"}
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Edit Dialog */}
      <Dialog open={!!editingKid} onOpenChange={(open) => !open && setEditingKid(null)}>
        <DialogContent className="max-h-[90vh] flex flex-col">
          <DialogHeader>
            <DialogTitle className="font-serif text-2xl">Edit Kid Profile</DialogTitle>
          </DialogHeader>
          <Form {...editForm}>
            <form onSubmit={editForm.handleSubmit(onSubmitEdit)} className="space-y-4 pt-4 overflow-y-auto flex-1 pr-1">
              <FormField control={editForm.control} name="name" render={({ field }) => (
                <FormItem>
                  <FormLabel>First Name</FormLabel>
                  <FormControl><Input {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={editForm.control} name="age" render={({ field }) => (
                <FormItem>
                  <FormLabel>Age</FormLabel>
                  <FormControl><Input type="number" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={editForm.control} name="avatarUrl" render={({ field }) => (
                <FormItem>
                  <FormLabel>Avatar</FormLabel>
                  <FormControl>
                    <AvatarBuilder value={field.value ?? ""} onChange={field.onChange} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <div className="flex justify-end pt-4">
                <Button type="submit" disabled={updateKidMutation.isPending}>
                  {updateKidMutation.isPending ? "Saving..." : "Save Changes"}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {isLoading ? (
        <div className="py-20 flex justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
      ) : kids && kids.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {kids.map((kid) => (
            <Card key={kid.id} className="overflow-hidden border-border/60">
              <CardHeader className="bg-muted/30 border-b flex flex-row items-center gap-4 py-4">
                <div className="h-16 w-16 rounded-full bg-[#E8E8E8] text-muted-foreground flex items-center justify-center font-bold text-2xl shrink-0 overflow-hidden border-2 border-background">
                  {kid.avatarUrl ? (
                    <img src={kid.avatarUrl} alt={kid.name} className="w-full h-full object-cover" />
                  ) : (
                    kid.name.charAt(0)
                  )}
                </div>
                <div>
                  <CardTitle className="font-serif text-xl">{kid.name}</CardTitle>
                  <CardDescription>Age {kid.age}</CardDescription>
                </div>
              </CardHeader>
              <CardFooter className="flex justify-end gap-2 p-4 bg-card">
                <Button variant="outline" size="sm" onClick={() => openEditModal(kid)}>
                  <Pencil className="h-4 w-4 mr-2" /> Edit
                </Button>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="ghost" size="sm" className="text-destructive hover:bg-destructive/10 hover:text-destructive">
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Delete {kid.name}'s profile?</AlertDialogTitle>
                      <AlertDialogDescription>
                        This will remove the profile. Note: If they have active stands, you may need to delete or reassign those first.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction 
                        onClick={() => handleDelete(kid.id)}
                        className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                      >
                        Delete
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </CardFooter>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="border-dashed bg-muted/20">
          <CardContent className="flex flex-col items-center justify-center py-20 text-center">
            <UserRound className="h-16 w-16 text-muted-foreground/40 mb-4" />
            <h3 className="text-xl font-serif font-bold mb-2">No kids added yet</h3>
            <p className="text-muted-foreground mb-6 max-w-md">
              Create a profile for your child before setting up their lemonade stand or marketplace shop.
            </p>
            <Button onClick={() => setIsCreateOpen(true)} className="hover-elevate">
              <Plus className="mr-2 h-4 w-4" /> Add Kid Profile
            </Button>
          </CardContent>
        </Card>
      )}
    </DashboardLayout>
  );
}
