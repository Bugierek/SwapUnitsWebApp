'use client';

import * as React from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { Hand } from 'lucide-react';
import { useT } from '@/i18n/hooks';

export function FeatureRequestDialog() {
  const [isLoading, setIsLoading] = React.useState(false);
  const [category, setCategory] = React.useState('');
  const [fromUnit, setFromUnit] = React.useState('');
  const [toUnit, setToUnit] = React.useState('');
  const [additionalNotes, setAdditionalNotes] = React.useState('');
  const { toast } = useToast();
  const t = useT();
  const [open, setOpen] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const response = await fetch('/api/feature-request', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          category,
          fromUnit,
          toUnit,
          additionalNotes,
        }),
      });

      if (response.ok) {
        toast({
          title: t('Feature request submitted'),
          description: t('Thank you for your suggestion!'),
        });
        setOpen(false);
        setCategory('');
        setFromUnit('');
        setToUnit('');
        setAdditionalNotes('');
      } else {
        throw new Error('Failed to submit conversion pair request');
      }
    } catch (error) {
      console.error('Failed to submit feature request', error);
      toast({
        title: t('Error'),
        description: t('Failed to submit feature request. Please try again.'),
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className="inline-flex items-center gap-1.5 rounded-full border border-border/60 bg-[hsl(var(--control-background))]/80 px-3 py-1.5 text-sm font-semibold text-foreground transition hover:border-primary/60 hover:bg-primary/10 hover:text-primary"
        >
          <Hand className="h-4 w-4" aria-hidden="true" />
          {t('Request Conversion Pair')}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>{t('Request New Conversion Pair')}</DialogTitle>
          <DialogDescription>
            {t('Request a new unit conversion pair to be added to SwapUnits.')}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <label htmlFor="category" className="text-sm font-medium">
              {t('Category')}
            </label>
            <Input
              id="category"
              placeholder={t('e.g., length, energy, or propose a new category')}
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              required
            />
          </div>
          <div className="space-y-2">
            <label htmlFor="fromUnit" className="text-sm font-medium">
              {t('From Unit')}
            </label>
            <Input
              id="fromUnit"
              placeholder={t('e.g., kilometers, pounds, etc.')}
              value={fromUnit}
              onChange={(e) => setFromUnit(e.target.value)}
              required
            />
          </div>
          <div className="space-y-2">
            <label htmlFor="toUnit" className="text-sm font-medium">
              {t('To Unit')}
            </label>
            <Input
              id="toUnit"
              placeholder={t('e.g., miles, kilograms, etc.')}
              value={toUnit}
              onChange={(e) => setToUnit(e.target.value)}
              required
            />
          </div>
          <div className="space-y-2">
            <label htmlFor="additionalNotes" className="text-sm font-medium">
              {t('Additional Notes')}
            </label>
            <Textarea
              id="additionalNotes"
              placeholder={t('Any additional context or information...')}
              value={additionalNotes}
              onChange={(e) => setAdditionalNotes(e.target.value)}
            />
          </div>
          <DialogFooter>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? t('Submitting...') : t('Submit Request')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
