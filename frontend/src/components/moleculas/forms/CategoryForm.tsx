import { useState, type FormEvent } from "react";
import { Tag } from "lucide-react";
import { Button } from "@/components/atoms/Button";
import { ColorPicker } from "@/components/moleculas/ColorPicker";
import {
  Field,
  FieldGroup,
  Form,
  FormActions,
  MoneyInput,
  PercentInput,
  StyledInput,
} from "@/components/moleculas/FormControls";
import { categoryColorOptions } from "@/components/moleculas/forms/category-colors";
import { numberText, text } from "@/components/moleculas/forms/form-utils";
import { categoryIconOptions } from "@/lib/category-icons";
import styles from "@/components/templates/FinanceDashboard.module.css";

export function CategoryForm(props: {
  editing: Record<string, unknown> | null;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onCancel: () => void;
}) {
  const editing = props.editing ?? {};
  const editingId = text(editing, "id", "new");
  const initialName = text(editing, "nome");
  const initialColor = text(editing, "cor", "#10b981");
  const initialIcon = text(editing, "icone", "CircleDollarSign");
  const [categoryName, setCategoryName] = useState(initialName);
  const [selectedColor, setSelectedColor] = useState(initialColor);
  const [selectedIcon, setSelectedIcon] = useState(initialIcon);

  const SelectedIcon = categoryIconOptions.find((option) => option.name === selectedIcon)?.icon ?? Tag;

  return (
    <Form key={editingId} onSubmit={props.onSubmit}>
      <input name="icone" type="hidden" value={selectedIcon} />
      <Field label="Nome">
        <StyledInput
          name="nome"
          onChange={(event) => setCategoryName(event.target.value)}
          required
          value={categoryName}
        />
      </Field>
      <ColorPicker
        defaultValue={initialColor}
        label="Cor"
        name="cor"
        onChange={setSelectedColor}
        options={categoryColorOptions}
        value={selectedColor}
      />
      <div className={styles.field}>
        <span>Ícone</span>
        <div className={styles.iconPicker} role="radiogroup" aria-label="Ícones de categoria">
          {categoryIconOptions.map((option) => {
            const Icon = option.icon;
            const isSelected = selectedIcon === option.name;
            return (
              <Button
                aria-checked={isSelected}
                className={`${styles.iconOption} ${isSelected ? styles.iconOptionActive : ""}`}
                key={option.name}
                onClick={() => setSelectedIcon(option.name)}
                role="radio"
                type="button"
                title={option.label}
                variant="secondary"
              >
                <Icon size={20} />
              </Button>
            );
          })}
        </div>
      </div>
      <div className={styles.categoryPreviewCard}>
        <span className={styles.categoryPreviewIcon} style={{ backgroundColor: selectedColor }}>
          <SelectedIcon size={18} />
        </span>
        <div>
          <strong>{categoryName || "Nova categoria"}</strong>
          <span>Preview da categoria</span>
        </div>
      </div>
      <FieldGroup>
        <Field label="Ideal">
          <PercentInput name="percentualAlocacao" step="0.1" defaultValue={numberText(editing, "percentualAlocacao")} />
        </Field>
        <Field label="Limite">
          <MoneyInput name="limiteMaximo" step="0.01" defaultValue={numberText(editing, "limiteMaximo")} />
        </Field>
      </FieldGroup>
      <FormActions editing={Boolean(props.editing)} onCancel={props.onCancel} />
    </Form>
  );
}
