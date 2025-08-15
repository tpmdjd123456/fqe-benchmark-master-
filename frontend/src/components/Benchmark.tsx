// BenchmarkList.tsx

import React, { useState } from "react";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useBenchmarks } from "@/hooks/useBenchmark";
import { useBenchmarkStore, Benchmark } from "@/store/benchmarkStore";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Plus, Edit, Trash2 } from "lucide-react";
import { isAxiosError } from 'axios';
import { motion, AnimatePresence } from "motion/react";
import {
  AlertDialog,
  AlertDialogTrigger,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Link } from "@tanstack/react-router";

const benchmarkFormSchema = z.object({
  name: z.string().nonempty({ message: "Name is required." }),
  description: z.string().nonempty({ message: "Description is required." }),
  repetitions: z.coerce
    .number({ invalid_type_error: "Repetitions must be a number." })
    .min(1, { message: "At least 1 repetition." }),
  query_interval: z.coerce
    .number({ invalid_type_error: "Interval must be a number." })
    .min(0, { message: "Interval cannot be negative." }),
});

type BenchmarkFormValues = z.infer<typeof benchmarkFormSchema>;

export const BenchmarkList: React.FC = () => {
  const { benchmarks, loading, updateBenchmark, deleteBenchmark } =
    useBenchmarks();
  const benchmarkStore = useBenchmarkStore;

  const [editingId, setEditingId] = useState<number | null>(null);
  const [confirmingId, setConfirmingId] = useState<number | null>(null);
  const [deletingIds, setDeletingIds] = useState<number[]>([]);

  const form = useForm<BenchmarkFormValues>({
    resolver: zodResolver(benchmarkFormSchema),
    defaultValues: {
      name: "",
      description: "",
      repetitions: 1,
      query_interval: 0,
    },
  });

  const startEdit = (b: Benchmark) => {
    form.reset({
      name: b.name,
      description: b.description,
      repetitions: b.repetitions,
      query_interval: b.query_interval,
    });
    setEditingId(b.id);
  };

  const onSave = form.handleSubmit(async (values) => {
    if (editingId === null) return;
    const original = benchmarks.find((b) => b.id === editingId);
    if (!original) return;
    const updated: Benchmark = { ...original, ...values };

    await updateBenchmark(updated);
    const { error } = benchmarkStore.getState();
    if (error) {
      toast.error("Update failed", { description: error });
    } else {
      toast.success("Benchmark updated.");
      setEditingId(null);
    }
  });

  const confirmDelete = async (id: number) => {
    setDeletingIds((ids) => [...ids, id]);
    await deleteBenchmark(id);
    const { error } = benchmarkStore.getState();
    if (error) {
      toast.error("Failed to delete benchmark", { description: error });
    } else {
      toast.success("Benchmark deleted.");
    }
    setDeletingIds((ids) => ids.filter((x) => x !== id));
    setConfirmingId(null);
  };

  return (
    <div className="px-6 py-6">
      <div className="max-w-7xl mx-auto space-y-4">
        {/* Benchmark Grid */}
        <Card>
          <CardContent className="p-6">
            {/* Header with Create Button */}
            <div className="flex justify-end items-center mb-6">
              <CreateBenchmarkDialog />
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {loading && benchmarks.length === 0 ? (
        Array.from({ length: 6 }).map((_, i) => (
          <Card key={i} className="h-full flex flex-col justify-between">
            <CardContent className="space-y-3 py-6">
              <Skeleton className="h-6 w-2/3" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-5/6" />
              <Skeleton className="h-4 w-1/3" />
            </CardContent>
            <CardFooter className="space-x-2">
              <Skeleton className="h-8 w-20" />
              <Skeleton className="h-8 w-20" />
            </CardFooter>
          </Card>
        ))
      ) : (
        <AnimatePresence mode="popLayout" initial={false}>
          {benchmarks.map((b) => (
            <motion.div
              key={b.id}
              layout
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.25 }}
            >
              <Card className="h-full flex flex-col justify-between hover:shadow-lg transition-shadow">
                {editingId === b.id ? (
                  <Form {...form}>
                    <form onSubmit={onSave}>
                      <CardContent className="space-y-4">
                        {/* Name */}
                        <FormField
                          control={form.control}
                          name="name"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Name</FormLabel>
                              <FormControl>
                                <Input
                                  placeholder="Benchmark name"
                                  {...field}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="description"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Description</FormLabel>
                              <FormControl>
                                <Textarea
                                  placeholder="What does this benchmark test?"
                                  className="resize-none"
                                  {...field}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <div className="flex space-x-4">
                          <FormField
                            control={form.control}
                            name="repetitions"
                            render={({ field }) => (
                              <FormItem className="flex-1 flex flex-col">
                                <FormLabel>Repetitions</FormLabel>
                                <FormControl>
                                  <Input type="number" {...field} />
                                </FormControl>
                                <div className="min-h-[1.25rem]">
                                  <FormMessage />
                                </div>
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={form.control}
                            name="query_interval"
                            render={({ field }) => (
                              <FormItem className="flex-1 flex flex-col">
                                <FormLabel>Interval (s)</FormLabel>
                                <FormControl>
                                  <Input type="number" {...field} />
                                </FormControl>
                                <div className="min-h-[1.25rem]">
                                  <FormMessage />
                                </div>
                              </FormItem>
                            )}
                          />
                        </div>
                      </CardContent>
                      <CardFooter className="flex justify-end space-x-2 mt-2">
                        <Button
                          variant="secondary"
                          size="sm"
                          type="button"
                          onClick={() => setEditingId(null)}
                        >
                          Cancel
                        </Button>
                        <Button size="sm" type="submit">
                          Save
                        </Button>
                      </CardFooter>
                    </form>
                  </Form>
                ) : (
                  <>
                    <CardContent>
                      <Link
                        to="/benchmarks/$benchmarkId"
                        params={{ benchmarkId: b.index! }}
                        className="block no-underline hover:underline"
                      >
                        <h3 className="text-lg font-semibold">{`${b.index}. ${b.name}`}</h3>
                      </Link>
                      <p className="text-sm text-muted-foreground mt-1">
                        {b.description}
                      </p>
                      <Separator className="my-3" />
                      <p className="text-sm">
                        Reps:{" "}
                        <span className="font-medium">{b.repetitions}</span>
                      </p>
                      <p className="text-sm">
                        Interval:{" "}
                        <span className="font-medium">{b.query_interval}s</span>
                      </p>
                    </CardContent>
                    <CardFooter className="flex justify-end space-x-3">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => startEdit(b)}
                      >
                        <Edit className="w-4 h-4 mr-2" />
                        Edit
                      </Button>
                      <AlertDialog
                        open={confirmingId === b.id}
                        onOpenChange={(open) => {
                          if (!open) setConfirmingId(null);
                        }}
                      >
                        <AlertDialogTrigger asChild>
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={deletingIds.includes(b.id)}
                            onClick={() => setConfirmingId(b.id)}
                            className="text-destructive hover:text-destructive border-destructive/20 hover:bg-destructive/10"
                          >
                            <Trash2 className="w-4 h-4 mr-2" />
                            Delete
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>
                              Delete benchmark
                            </AlertDialogTitle>
                            <AlertDialogDescription>
                              Are you sure you want to delete “{b.name}”? This
                              action cannot be undone.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction
                              onClick={() => confirmDelete(b.id)}
                            >
                              Delete
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </CardFooter>
                  </>
                )}
              </Card>
            </motion.div>
          ))}
        </AnimatePresence>
      )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

// Create Benchmark Dialog Component
const CreateBenchmarkDialog: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    repetitions: 1,
    query_interval: 1
  });
  const createBenchmark = useBenchmarkStore(state => state.createBenchmark);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      toast.error('Please enter a benchmark name');
      return;
    }

    setLoading(true);
    try {
      const newBenchmark = await createBenchmark({
        name: formData.name,
        description: formData.description,
        repetitions: formData.repetitions,
        query_interval: formData.query_interval
      });
      
      setFormData({ name: '', description: '', repetitions: 1, query_interval: 1 });
      setOpen(false);
      toast.success(`Benchmark "${newBenchmark.name}" created successfully`);
    } catch (error) {
      console.error('Failed to create benchmark:', error);
      toast.error(isAxiosError(error) ? error.response?.data?.message || error.message : 'Failed to create benchmark');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="w-4 h-4 mr-2" />
          Create New Benchmark
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Create New Benchmark</DialogTitle>
          <DialogDescription>
            Create a new benchmark to configure FQE setups and queries.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="benchmark-name">Benchmark Name</Label>
            <Input
              id="benchmark-name"
              value={formData.name}
              onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
              placeholder="Enter benchmark name"
              required
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="benchmark-description">Description (Optional)</Label>
            <Textarea
              id="benchmark-description"
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              placeholder="Enter benchmark description"
              rows={3}
            />
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="benchmark-repetitions">Repetitions</Label>
              <Input
                id="benchmark-repetitions"
                type="number"
                min="1"
                value={formData.repetitions}
                onChange={(e) => setFormData(prev => ({ ...prev, repetitions: parseInt(e.target.value) || 1 }))}
                placeholder="1"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="benchmark-interval">Query Interval (s)</Label>
              <Input
                id="benchmark-interval"
                type="number"
                min="0"
                value={formData.query_interval}
                onChange={(e) => setFormData(prev => ({ ...prev, query_interval: parseInt(e.target.value) || 1 }))}
                placeholder="1"
              />
            </div>
          </div>
          
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading || !formData.name.trim()}>
              {loading ? 'Creating...' : 'Create Benchmark'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
