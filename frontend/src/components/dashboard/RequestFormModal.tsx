import React, { useEffect, useState } from 'react';
import { DONATION_UNITS } from '../../constants/itemCatalog';
import { ItemCategory, UrgencyLevel } from '../../types';
import { Button } from '../common/Button';
import { Input, Select, Textarea } from '../common/Input';
import { SearchableItemPicker } from '../forms/SearchableItemPicker';
import { Modal } from '../modals/Modal';

export interface RequestFormValues {
  itemName: string;
  isCustomItem: boolean;
  category: ItemCategory;
  quantityRequired: number;
  unit: string;
  urgency: UrgencyLevel;
  requiredDate: string;
  location: string;
  size: string;
  specifications: string;
  notes: string;
}

interface RequestFormModalProps {
  open: boolean;
  onClose: () => void;
  defaultLocation: string;
  onSubmit: (values: RequestFormValues) => Promise<void>;
}

export function RequestFormModal({
  open,
  onClose,
  defaultLocation,
  onSubmit,
}: RequestFormModalProps) {
  const [category, setCategory] = useState<ItemCategory>(ItemCategory.WINTER_CLOTHING);
  const [itemName, setItemName] = useState('');
  const [isCustomItem, setIsCustomItem] = useState(false);
  const [quantityRequired, setQuantityRequired] = useState('20');
  const [unit, setUnit] = useState('pieces');
  const [urgency, setUrgency] = useState<UrgencyLevel>(UrgencyLevel.HIGH);
  const [requiredDate, setRequiredDate] = useState('2026-12-22');
  const [location, setLocation] = useState(defaultLocation);
  const [size, setSize] = useState('');
  const [specifications, setSpecifications] = useState('');
  const [notes, setNotes] = useState('');
  const [itemError, setItemError] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setCategory(ItemCategory.WINTER_CLOTHING);
    setItemName('');
    setIsCustomItem(false);
    setQuantityRequired('20');
    setUnit('pieces');
    setUrgency(UrgencyLevel.HIGH);
    setRequiredDate('2026-12-22');
    setLocation(defaultLocation);
    setSize('');
    setSpecifications('');
    setNotes('');
    setItemError('');
    setError('');
  }, [open, defaultLocation]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setItemError('');
    setError('');

    if (!itemName.trim()) {
      setItemError('Select a catalog item or enter a custom item name.');
      return;
    }

    const qty = Number(quantityRequired);
    if (!Number.isFinite(qty) || qty <= 0) {
      setError('Enter a valid quantity greater than 0.');
      return;
    }

    if (!location.trim()) {
      setError('Please provide the shelter location.');
      return;
    }

    setSaving(true);
    try {
      await onSubmit({
        itemName: itemName.trim(),
        isCustomItem,
        category,
        quantityRequired: qty,
        unit: unit.trim().toLowerCase(),
        urgency,
        requiredDate,
        location: location.trim(),
        size: size.trim(),
        specifications: specifications.trim(),
        notes: notes.trim(),
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit shelter request.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title="Submit supply requirement"
      subtitle="Request any essential item — choose from the catalog or enter a custom item name."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <SearchableItemPicker
          key={`req-${open ? 'open' : 'closed'}`}
          category={category}
          itemName={itemName}
          isCustomItem={isCustomItem}
          error={itemError}
          onCategoryChange={(nextCat) => setCategory(nextCat)}
          onItemSelect={(val) => {
            setItemName(val.itemName);
            setCategory(val.category);
            setIsCustomItem(val.isCustomItem);
            if (val.defaultUnit) setUnit(val.defaultUnit);
            setItemError('');
          }}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Input
            label="Quantity required"
            type="number"
            min={0.5}
            step="any"
            required
            value={quantityRequired}
            onChange={(e) => setQuantityRequired(e.target.value)}
          />
          <Select
            label="Unit"
            required
            value={unit}
            onChange={(e) => setUnit(e.target.value)}
            options={DONATION_UNITS.map((u) => ({ value: u.value, label: u.label }))}
          />
          <Select
            label="Urgency"
            required
            value={urgency}
            onChange={(e) => setUrgency(e.target.value as UrgencyLevel)}
            options={[
              { value: UrgencyLevel.CRITICAL, label: 'Critical' },
              { value: UrgencyLevel.HIGH, label: 'High' },
              { value: UrgencyLevel.MEDIUM, label: 'Medium' },
              { value: UrgencyLevel.NORMAL, label: 'Normal' },
            ]}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Input
            label="Required by date"
            type="date"
            required
            value={requiredDate}
            onChange={(e) => setRequiredDate(e.target.value)}
          />
          <Input
            label="Size (optional)"
            value={size}
            onChange={(e) => setSize(e.target.value)}
            placeholder="e.g. Adult, Youth, Double"
          />
          <Input
            label="Location"
            required
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Neighbourhood, city"
          />
        </div>

        <Input
          label="Item specifications"
          value={specifications}
          onChange={(e) => setSpecifications(e.target.value)}
          placeholder="e.g. Sealed packs with ≥3 months shelf life, wool blend, waterproof"
        />

        <Textarea
          label="Additional notes"
          rows={2}
          placeholder="Drop-off gate instructions, intake hours, or contact notes."
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />

        {error && (
          <p role="alert" className="text-xs text-[#9B2C2C]">
            {error}
          </p>
        )}

        <div className="flex justify-end gap-3 pt-2">
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" loading={saving}>
            Submit request
          </Button>
        </div>
      </form>
    </Modal>
  );
}
