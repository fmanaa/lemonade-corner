import { useState, useRef } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { useListStands, useListKids, useCreateStand, useUpdateStand, useDeleteStand, useListCharities } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Plus, Pencil, Trash2, Loader2, Store, HeartHandshake, Upload, X, MapPin } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { Link } from "wouter";

const imageFieldSchema = z.string().optional().refine(
  (v) => !v || v === "" || v.startsWith("data:") || /^https?:\/\/.+/.test(v),
  { message: "Must be a valid URL or uploaded image" }
).or(z.literal(""));

function ImagePickerField({
  value,
  onChange,
  label,
  sizeHint,
  placeholder = "https://...",
}: {
  value: string;
  onChange: (v: string) => void;
  label: string;
  sizeHint: string;
  placeholder?: string;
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
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium leading-none">{label} <span className="text-muted-foreground font-normal">(Optional)</span></span>
        <span className="text-[11px] text-muted-foreground">{sizeHint}</span>
      </div>
      {isDataUrl ? (
        <div className="relative flex items-center gap-3 p-2 border rounded-md bg-muted/20">
          <img src={value} alt="preview" className="h-10 w-10 object-cover rounded border shrink-0" />
          <span className="text-xs text-muted-foreground truncate flex-1">Local image selected</span>
          <button type="button" onClick={() => onChange("")} className="text-muted-foreground hover:text-destructive shrink-0">
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <Input
          placeholder={placeholder}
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

const CA_PROVINCES = [
  { code: "AB", name: "Alberta" }, { code: "BC", name: "British Columbia" },
  { code: "MB", name: "Manitoba" }, { code: "NB", name: "New Brunswick" },
  { code: "NL", name: "Newfoundland and Labrador" }, { code: "NS", name: "Nova Scotia" },
  { code: "NT", name: "Northwest Territories" }, { code: "NU", name: "Nunavut" },
  { code: "ON", name: "Ontario" }, { code: "PE", name: "Prince Edward Island" },
  { code: "QC", name: "Quebec" }, { code: "SK", name: "Saskatchewan" },
  { code: "YT", name: "Yukon" },
];

const US_STATES_LIST = [
  { code: "AL", name: "Alabama" }, { code: "AK", name: "Alaska" }, { code: "AZ", name: "Arizona" },
  { code: "AR", name: "Arkansas" }, { code: "CA", name: "California" }, { code: "CO", name: "Colorado" },
  { code: "CT", name: "Connecticut" }, { code: "DE", name: "Delaware" }, { code: "FL", name: "Florida" },
  { code: "GA", name: "Georgia" }, { code: "HI", name: "Hawaii" }, { code: "ID", name: "Idaho" },
  { code: "IL", name: "Illinois" }, { code: "IN", name: "Indiana" }, { code: "IA", name: "Iowa" },
  { code: "KS", name: "Kansas" }, { code: "KY", name: "Kentucky" }, { code: "LA", name: "Louisiana" },
  { code: "ME", name: "Maine" }, { code: "MD", name: "Maryland" }, { code: "MA", name: "Massachusetts" },
  { code: "MI", name: "Michigan" }, { code: "MN", name: "Minnesota" }, { code: "MS", name: "Mississippi" },
  { code: "MO", name: "Missouri" }, { code: "MT", name: "Montana" }, { code: "NE", name: "Nebraska" },
  { code: "NV", name: "Nevada" }, { code: "NH", name: "New Hampshire" }, { code: "NJ", name: "New Jersey" },
  { code: "NM", name: "New Mexico" }, { code: "NY", name: "New York" }, { code: "NC", name: "North Carolina" },
  { code: "ND", name: "North Dakota" }, { code: "OH", name: "Ohio" }, { code: "OK", name: "Oklahoma" },
  { code: "OR", name: "Oregon" }, { code: "PA", name: "Pennsylvania" }, { code: "RI", name: "Rhode Island" },
  { code: "SC", name: "South Carolina" }, { code: "SD", name: "South Dakota" }, { code: "TN", name: "Tennessee" },
  { code: "TX", name: "Texas" }, { code: "UT", name: "Utah" }, { code: "VT", name: "Vermont" },
  { code: "VA", name: "Virginia" }, { code: "WA", name: "Washington" }, { code: "WV", name: "West Virginia" },
  { code: "WI", name: "Wisconsin" }, { code: "WY", name: "Wyoming" },
];

const standSchema = z.object({
  kidId: z.coerce.number().min(1, "Please select a kid"),
  name: z.string().min(3, "Stand name must be at least 3 characters"),
  description: z.string().min(10, "Please provide a short description"),
  charityId: z.coerce.number().min(1, "Please choose a charity"),
  charityPercent: z.coerce.number().min(0).max(100),
  bannerUrl: imageFieldSchema,
  logoUrl: imageFieldSchema,
  pickupEnabled: z.boolean(),
  pickupStreet: z.string().optional(),
  pickupCity: z.string().optional(),
  pickupRegion: z.string().optional(),
  pickupCountry: z.enum(["CA", "US"]).optional(),
  pickupPostalCode: z.string().optional(),
  pickupNotes: z.string().optional(),
}).refine(
  (data) => !data.pickupEnabled || (data.pickupStreet?.trim() && data.pickupCity?.trim() && data.pickupRegion?.trim() && data.pickupCountry),
  { message: "Street, city, state/province, and country are required for local pickup", path: ["pickupStreet"] }
);

export default function ManageStands() {
  const { data: stands, isLoading: isLoadingStands } = useListStands({ mine: true });
  const { data: kids, isLoading: isLoadingKids } = useListKids();
  const { data: charities, isLoading: isLoadingCharities } = useListCharities();

  const createStandMutation = useCreateStand();
  const updateStandMutation = useUpdateStand();
  const deleteStandMutation = useDeleteStand();

  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingStand, setEditingStand] = useState<number | null>(null);

  const createForm = useForm<z.infer<typeof standSchema>>({
    resolver: zodResolver(standSchema),
    defaultValues: {
      name: "", description: "", charityId: 0, charityPercent: 10, bannerUrl: "", logoUrl: "",
      pickupEnabled: false, pickupStreet: "", pickupCity: "", pickupRegion: "",
      pickupCountry: undefined, pickupPostalCode: "", pickupNotes: "",
    }
  });

  const editForm = useForm<z.infer<typeof standSchema>>({
    resolver: zodResolver(standSchema)
  });

  const buildPickupPayload = (values: z.infer<typeof standSchema>) => values.pickupEnabled
    ? {
        pickupEnabled: true,
        pickupStreet: values.pickupStreet?.trim() || null,
        pickupCity: values.pickupCity?.trim() || null,
        pickupRegion: values.pickupRegion?.trim() || null,
        pickupCountry: values.pickupCountry ?? null,
        pickupPostalCode: values.pickupPostalCode?.trim() || null,
        pickupNotes: values.pickupNotes?.trim() || null,
      }
    : {
        pickupEnabled: false,
        pickupStreet: null, pickupCity: null, pickupRegion: null,
        pickupCountry: null, pickupPostalCode: null, pickupNotes: null,
      };

  const onSubmitCreate = (values: z.infer<typeof standSchema>) => {
    createStandMutation.mutate({
      data: {
        kidId: values.kidId,
        name: values.name,
        description: values.description,
        charityId: values.charityId,
        charityPercent: values.charityPercent,
        bannerUrl: values.bannerUrl || null,
        logoUrl: values.logoUrl || null,
        ...buildPickupPayload(values),
      }
    }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["/api/stands"] });
        setIsCreateOpen(false);
        createForm.reset();
        toast({ title: "Stand created successfully!" });
      },
      onError: (err: any) => {
        toast({ title: "Could not create stand", description: err?.response?.data?.error ?? err?.message ?? "Try again", variant: "destructive" });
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
        charityId: values.charityId,
        charityPercent: values.charityPercent,
        bannerUrl: values.bannerUrl || null,
        logoUrl: values.logoUrl || null,
        ...buildPickupPayload(values),
      }
    }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["/api/stands"] });
        setEditingStand(null);
        toast({ title: "Stand updated successfully!" });
      },
      onError: (err: any) => {
        toast({ title: "Could not update stand", description: err?.response?.data?.error ?? err?.message ?? "Try again", variant: "destructive" });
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
      kidId: stand.kidId,
      name: stand.name,
      description: stand.description,
      charityId: stand.charityId,
      charityPercent: stand.charityPercent,
      bannerUrl: stand.bannerUrl || "",
      logoUrl: stand.logoUrl || "",
      pickupEnabled: !!stand.pickupEnabled,
      pickupStreet: stand.pickupStreet || "",
      pickupCity: stand.pickupCity || "",
      pickupRegion: stand.pickupRegion || "",
      pickupCountry: (stand.pickupCountry === "CA" || stand.pickupCountry === "US") ? stand.pickupCountry : undefined,
      pickupPostalCode: stand.pickupPostalCode || "",
      pickupNotes: stand.pickupNotes || "",
    });
    setEditingStand(stand.id);
  };

  const hasKids = kids && kids.length > 0;

  const PickupFields = ({ form }: { form: any }) => {
    const country = form.watch("pickupCountry");
    const enabled = form.watch("pickupEnabled");
    const regionOptions = country === "US" ? US_STATES_LIST : CA_PROVINCES;
    const regionLabel = country === "US" ? "State" : "Province";

    return (
      <div className="p-4 bg-secondary/10 rounded-lg border border-secondary/20 space-y-4">
        <FormField control={form.control} name="pickupEnabled" render={({ field }) => (
          <FormItem className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <FormLabel className="flex items-center gap-2 text-base">
                <MapPin className="h-4 w-4 text-secondary-foreground" />
                Offer Local Pickup
              </FormLabel>
              <FormDescription className="text-xs">
                Buyers can choose to pick up orders in person at your address. (Available in Canada and the United States only.)
              </FormDescription>
            </div>
            <FormControl>
              <Switch
                checked={!!field.value}
                onCheckedChange={(v) => {
                  field.onChange(v);
                  if (!v) {
                    form.setValue("pickupStreet", "");
                    form.setValue("pickupCity", "");
                    form.setValue("pickupRegion", "");
                    form.setValue("pickupCountry", undefined);
                    form.setValue("pickupPostalCode", "");
                    form.setValue("pickupNotes", "");
                  }
                }}
              />
            </FormControl>
          </FormItem>
        )} />

        {enabled && (
          <div className="space-y-3 pt-2 border-t border-secondary/20">
            <p className="font-semibold text-sm text-foreground">Pickup Address</p>

            <FormField control={form.control} name="pickupStreet" render={({ field }) => (
              <FormItem>
                <FormLabel>Street Address</FormLabel>
                <FormControl><Input placeholder="123 Main St" {...field} value={field.value ?? ""} /></FormControl>
                <FormMessage />
              </FormItem>
            )} />

            <FormField control={form.control} name="pickupCity" render={({ field }) => (
              <FormItem>
                <FormLabel>City</FormLabel>
                <FormControl><Input placeholder="Toronto" {...field} value={field.value ?? ""} /></FormControl>
                <FormMessage />
              </FormItem>
            )} />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField control={form.control} name="pickupCountry" render={({ field }) => (
                <FormItem>
                  <FormLabel>Country</FormLabel>
                  <Select
                    value={field.value ?? ""}
                    onValueChange={(v) => {
                      field.onChange(v);
                      form.setValue("pickupRegion", "");
                    }}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select country" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="CA">Canada</SelectItem>
                      <SelectItem value="US">United States</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )} />

              <FormField control={form.control} name="pickupRegion" render={({ field }) => (
                <FormItem>
                  <FormLabel>{regionLabel}</FormLabel>
                  <Select
                    value={field.value ?? ""}
                    onValueChange={field.onChange}
                    disabled={!country}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder={country ? `Select ${regionLabel.toLowerCase()}` : "Choose country first"} />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent className="max-h-60 overflow-y-auto">
                      {regionOptions.map(r => (
                        <SelectItem key={r.code} value={r.code}>{r.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )} />
            </div>

            <FormField control={form.control} name="pickupPostalCode" render={({ field }) => (
              <FormItem>
                <FormLabel>
                  {country === "US" ? "ZIP Code" : "Postal Code"}{" "}
                  <span className="text-muted-foreground font-normal">(Optional)</span>
                </FormLabel>
                <FormControl>
                  <Input placeholder={country === "US" ? "10001" : "M5V 3A8"} {...field} value={field.value ?? ""} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )} />

            <FormField control={form.control} name="pickupNotes" render={({ field }) => (
              <FormItem>
                <FormLabel>
                  Pickup Instructions <span className="text-muted-foreground font-normal">(Optional)</span>
                </FormLabel>
                <FormControl>
                  <Textarea
                    rows={2}
                    placeholder="e.g. Ring the doorbell, available weekends 10am–4pm"
                    {...field}
                    value={field.value ?? ""}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )} />
          </div>
        )}
      </div>
    );
  };

  const CharityPickerField = ({ form }: { form: any }) => (
    <div className="p-4 bg-accent/10 rounded-lg border border-accent/20 space-y-4">
      <div>
        <p className="text-sm text-muted-foreground flex items-center gap-2">
          <HeartHandshake className="h-4 w-4 text-accent-foreground shrink-0" />
          Lemonade Corner will automatically donate this percentage from every sale to a charity of your choosing.
        </p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <FormField control={form.control} name="charityId" render={({ field }) => (
          <FormItem>
            <FormLabel>Choose a Charity</FormLabel>
            <Select onValueChange={field.onChange} value={field.value?.toString()}>
              <FormControl>
                <SelectTrigger>
                  <SelectValue placeholder="Select a charity…" />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                {isLoadingCharities ? (
                  <SelectItem value="0" disabled>Loading…</SelectItem>
                ) : charities?.map(c => (
                  <SelectItem key={c.id} value={c.id.toString()}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        )} />
        <FormField control={form.control} name="charityPercent" render={({ field }) => (
          <FormItem>
            <FormLabel>% of Sales to Donate</FormLabel>
            <FormControl><Input type="number" min="0" max="100" {...field} /></FormControl>
            <FormDescription className="text-xs">Between 0% and 100%</FormDescription>
            <FormMessage />
          </FormItem>
        )} />
      </div>
      {form.watch("charityId") > 0 && charities && (
        <div className="text-xs text-muted-foreground bg-background rounded-md px-3 py-2 border">
          {charities.find((c: any) => c.id === Number(form.watch("charityId")))?.description}
        </div>
      )}
    </div>
  );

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

                <CharityPickerField form={createForm} />

                <PickupFields form={createForm} />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField control={createForm.control} name="logoUrl" render={({ field }) => (
                    <FormItem>
                      <FormControl>
                        <ImagePickerField
                          label="Logo Image"
                          sizeHint="Recommended: 200 × 200 px"
                          value={field.value ?? ""}
                          onChange={field.onChange}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={createForm.control} name="bannerUrl" render={({ field }) => (
                    <FormItem>
                      <FormControl>
                        <ImagePickerField
                          label="Banner Image"
                          sizeHint="Recommended: 1200 × 400 px"
                          value={field.value ?? ""}
                          onChange={field.onChange}
                        />
                      </FormControl>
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

              <CharityPickerField form={editForm} />

              <PickupFields form={editForm} />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField control={editForm.control} name="logoUrl" render={({ field }) => (
                  <FormItem>
                    <FormControl>
                      <ImagePickerField
                        label="Logo Image"
                        sizeHint="Recommended: 200 × 200 px"
                        value={field.value ?? ""}
                        onChange={field.onChange}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={editForm.control} name="bannerUrl" render={({ field }) => (
                  <FormItem>
                    <FormControl>
                      <ImagePickerField
                        label="Banner Image"
                        sizeHint="Recommended: 1200 × 400 px"
                        value={field.value ?? ""}
                        onChange={field.onChange}
                      />
                    </FormControl>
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
                  <HeartHandshake className="h-3.5 w-3.5 mr-2 shrink-0" />
                  We donate {stand.charityPercent}% of sales to {stand.charityName} on your behalf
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
