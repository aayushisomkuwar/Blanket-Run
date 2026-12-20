import React, { useEffect, useState } from 'react';
import {
  DONATION_UNITS,
  isFoodOrExpiryRelevant,
} from '../../constants/itemCatalog';
import { InventoryItem, ItemCategory, ItemCondition } from '../../types';
import { Button } from '../common/Button';
import { Input, Select, Textarea } from '../common/Input';
import { SearchableItemPicker } from '../forms/SearchableItemPicker';
import { Modal } from '../modals/Modal';

export interface InventoryFormValues {
  itemName: string;
  isCustomItem: boolean;
  category: ItemCategory;
  quantity: number;
  unit: string;
  condition?: ItemCondition;
  description: string;
  size: string;
  expiryDate: string;
  dateAdded: string;
  notes: string;
}

interface InventoryFormModalProps {
  open: boolean;
  onClose: () => void;
  editingItem?: InventoryItem | null;
  onSubmit: (values: InventoryFormValues) => Promise<void>;
}

export function InventoryFormModal({
  open,
  onClose,
  editingItem,
  onSubmit,
}: InventoryFormModalProps) {
  const [category, setCategory] = useState<ItemCategory>(ItemCategory.WINTER_CLOTHING);
  const [itemName, setItemName] = useState('');
  const [isCustomItem, setIsCustomItem] = useState(false);
  const [quantity, setQuantity] = useState('25');
  const [unit, setUnit] = useState('pieces');
  const [condition, setCondition] = useState<string>(ItemCondition.CLEANED_READY);
  const [description, setDescription] = useState('');
  const [size, setSize] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [dateAdded, setDateAdded] = useState(new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState('');
  const [itemError, setItemError] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (editingItem) {
      setCategory(editingItem.category);
      setItemName(editingItem.itemName);
      setIsCustomItem(Boolean(editingItem.isCustomItem));
      setQuantity(String(editingItem.quantity));
      setUnit(editingItem.unit);
      setCondition(editingItem.condition || '');
      setDescription(editingItem.description || '');
      setSize(editingItem.size || '');
      setExpiryDate(editingItem.expiryDate || '');
      setDateAdded(editingItem.dateAdded);
      setNotes(editingItem.notes || '');
    } else {
      setCategory(ItemCategory.WINTER_CLOTHING);
      setItemName('');
      setIsCustomItem(false);
      setQuantity('25');
      setUnit('pieces');
      setCondition(ItemCondition.CLEANED_READY);
      setDescription('');
      setSize('');
      setExpiryDate('');
      setDateAdded(new Date().toISOString().slice(0, 10));
      setNotes('');
    }
    setItemError('');
    setError('');
  }, [open, editingItem]);

  const showExpiryEmphasis = isFoodOrExpiryRelevant(category);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setItemError('');
    setError('');

    if (!itemName.trim()) {
      setItemError('Select a catalog item or enter a custom item name.');
      return;
    }

    const qty = Number(quantity);
    if (!Number.isFinite(qty) || qty <= 0) {
      setError('Enter a valid quantity greater than 0.');
      return;
    }

    if (!unit.trim()) {
      setError('Please select a unit.');
      return;
    }

    if (editingItem && qty < editingItem.allocatedQuantity) {
      setError(
        `Quantity cannot be lower than allocated stock (${editingItem.allocatedQuantity} ${editingItem.unit}).`,
      );
      return;
    }

    setSaving(true);
    try {
      await onSubmit({
        itemName: itemName.trim(),
        isCustomItem,
        category,
        quantity: qty,
        unit: unit.trim().toLowerCase(),
        condition: condition ? (condition as ItemCondition) : undefined,
        description: description.trim(),
        size: size.trim(),
        expiryDate,
        dateAdded,
        notes: notes.trim(),
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save donation batch.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={editingItem ? `Edit donation ${editingItem.id}` : 'Register donated batch'}
      subtitle="Log any essential supply — choose from the catalog or enter a custom item name."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <SearchableItemPicker
          key={`${open}-${editingItem?.id || 'new'}`}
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
            label="Quantity"
            type="number"
            min={0.5}
            step="any"
            required
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            hint={
              editingItem
                ? `${editingItem.allocatedQuantity} ${editingItem.unit} allocated`
                : undefined
            }
          />
          <Select
            label="Unit"
            required
            value={unit}
            onChange={(e) => setUnit(e.target.value)}
            options={DONATION_UNITS.map((u) => ({ value: u.value, label: u.label }))}
          />
          <Select
            label="Condition (optional)"
            value={condition}
            onChange={(e) => setCondition(e.target.value)}
            options={[
              { value: '', label: 'Not specified' },
              { value: ItemCondition.NEW, label: 'New' },
              { value: ItemCondition.GENTLY_USED, label: 'Gently Used' },
              { value: ItemCondition.CLEANED_READY, label: 'Cleaned & Ready' },
              { value: ItemCondition.SEALED, label: 'Sealed / Unopened' },
              { value: ItemCondition.NOT_APPLICABLE, label: 'Not Applicable' },
            ]}
          />
        </div>

        <Input
          label="Description / specifications"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="e.g. Heavy woollen weave, contents of kit, pack count"
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Input
            label="Size (optional)"
            value={size}
            onChange={(e) => setSize(e.target.value)}
            placeholder="e.g. M–XL, Single, Youth"
          />
          <Input
            label={showExpiryEmphasis ? 'Expiry date (recommended)' : 'Expiry date (optional)'}
            type="date"
            value={expiryDate}
            onChange={(e) => setExpiryDate(e.target.value)}
            hint={showExpiryEmphasis ? 'For food & hygiene items' : 'If applicable'}
          />
          <Input
            label="Donation date"
            type="date"
            required
            value={dateAdded}
            onChange={(e) => setDateAdded(e.target.value)}
          />
        </div>

        <Textarea
          label="Handling & pickup notes"
          rows={2}
          placeholder="Bundling details, storage requirements, or gate instructions."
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
            {editingItem ? 'Save changes' : 'Add donation'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
