import { useState } from "react";
import { AdminLayout } from "@/components/layout";
import { useAdminListModels, useAdminCreateModel, useAdminUpdateModel, useAdminDeleteModel, useListCategories, useListProviders } from "@workspace/api-client-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Plus, Edit2, Trash2, Loader2 } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useQueryClient } from "@tanstack/react-query";
import { getAdminListModelsQueryKey } from "@workspace/api-client-react";

export default function AdminModels() {
  const { data: models, isLoading } = useAdminListModels();
  const { data: categories } = useListCategories();
  const { data: providers } = useListProviders();
  const queryClient = useQueryClient();

  const createMutation = useAdminCreateModel();
  const deleteMutation = useAdminDeleteModel();

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    slug: "",
    modelKey: "",
    modelType: "text",
    categoryId: "",
    providerId: "",
    creditCost: "10",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createMutation.mutateAsync({
        data: {
          name: formData.name,
          slug: formData.slug,
          modelKey: formData.modelKey,
          modelType: formData.modelType as "text"|"image"|"video"|"agent",
          categoryId: parseInt(formData.categoryId, 10),
          providerId: parseInt(formData.providerId, 10),
          creditCost: parseInt(formData.creditCost, 10),
          inputCostPerUnit: 0,
          outputCostPerUnit: 0,
          costUnitType: "request",
          isActive: true,
          isFeatured: false,
          isNew: true,
          isPopular: false,
          sortOrder: 0,
          tags: []
        }
      });
      setIsDialogOpen(false);
      queryClient.invalidateQueries({ queryKey: getAdminListModelsQueryKey() });
    } catch (e) {
      console.error(e);
    }
  };

  const handleDelete = async (id: number) => {
    if (confirm("Are you sure you want to delete this model?")) {
      await deleteMutation.mutateAsync({ id });
      queryClient.invalidateQueries({ queryKey: getAdminListModelsQueryKey() });
    }
  };

  return (
    <AdminLayout>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-display font-bold">AI Models</h1>
          <p className="text-muted-foreground mt-1">Manage the AI models available on the platform.</p>
        </div>
        
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-primary hover:bg-primary/90 text-white gap-2">
              <Plus className="w-4 h-4" /> Add Model
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-card border-white/10 sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>Add New Model</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4 pt-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Name</Label>
                  <Input required value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="bg-background" />
                </div>
                <div className="space-y-2">
                  <Label>Slug</Label>
                  <Input required value={formData.slug} onChange={e => setFormData({...formData, slug: e.target.value})} className="bg-background" />
                </div>
              </div>
              
              <div className="space-y-2">
                <Label>Model Key (API Identifier)</Label>
                <Input required value={formData.modelKey} onChange={e => setFormData({...formData, modelKey: e.target.value})} className="bg-background" />
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>Type</Label>
                  <Select value={formData.modelType} onValueChange={v => setFormData({...formData, modelType: v})}>
                    <SelectTrigger className="bg-background"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="text">Text</SelectItem>
                      <SelectItem value="image">Image</SelectItem>
                      <SelectItem value="video">Video</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Provider</Label>
                  <Select value={formData.providerId} onValueChange={v => setFormData({...formData, providerId: v})}>
                    <SelectTrigger className="bg-background"><SelectValue placeholder="Select" /></SelectTrigger>
                    <SelectContent>
                      {providers?.map(p => <SelectItem key={p.id} value={p.id.toString()}>{p.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Category</Label>
                  <Select value={formData.categoryId} onValueChange={v => setFormData({...formData, categoryId: v})}>
                    <SelectTrigger className="bg-background"><SelectValue placeholder="Select" /></SelectTrigger>
                    <SelectContent>
                      {categories?.map(c => <SelectItem key={c.id} value={c.id.toString()}>{c.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Credit Cost</Label>
                <Input type="number" required value={formData.creditCost} onChange={e => setFormData({...formData, creditCost: e.target.value})} className="bg-background" />
              </div>

              <Button type="submit" className="w-full" disabled={createMutation.isPending}>
                {createMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : "Save Model"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="bg-card/50 border border-white/5 rounded-xl shadow-lg overflow-hidden">
        <Table>
          <TableHeader className="bg-secondary/30">
            <TableRow className="border-white/5">
              <TableHead>Model</TableHead>
              <TableHead>Provider</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Cost</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow><TableCell colSpan={6} className="text-center py-8">Loading...</TableCell></TableRow>
            ) : models?.map((model) => (
              <TableRow key={model.id} className="border-white/5 hover:bg-white/[0.02]">
                <TableCell className="font-medium">
                  <div>{model.name}</div>
                  <div className="text-xs text-muted-foreground font-mono">{model.modelKey}</div>
                </TableCell>
                <TableCell>{model.provider.name}</TableCell>
                <TableCell><Badge variant="outline" className="uppercase text-[10px]">{model.modelType}</Badge></TableCell>
                <TableCell className="font-mono">{model.creditCost} cr</TableCell>
                <TableCell>
                  <Badge className={model.isActive ? "bg-green-500/20 text-green-400 border-0" : "bg-red-500/20 text-red-400 border-0"}>
                    {model.isActive ? "Active" : "Disabled"}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex items-center justify-end gap-2">
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-primary">
                      <Edit2 className="w-4 h-4" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => handleDelete(model.id)} className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10">
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </AdminLayout>
  );
}
