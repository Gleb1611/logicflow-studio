/*
 * ============================================================================
 *  КАТАЛОГ КОМПОНЕНТОВ — ТОНКАЯ ОБЁРТКА НАД БИБЛИОТЕКОЙ
 * ============================================================================
 *  РАНЬШЕ здесь лежали switch-и на 400 строк: список элементов, их
 *  размеры и пины. Теперь всё это — в файлах самих элементов
 *  (src/library/components/*.tsx), а этот файл лишь отдаёт наружу
 *  привычные имена: COMPONENT_CATALOG (для палитры) и getNodeGeometry
 *  (для холста, движка и анализатора). Так остальной код приложения
 *  не пришлось переписывать.
 * ============================================================================
 */
import { CircuitNode, ComponentType, ICDefinition } from '../types/circuit';
import { getDefinition, LIBRARY, NodeGeometry } from '../library';
import { NodeProperties } from '../types/circuit';

/* Переэкспорты, чтобы старые импорты (engine/catalog) продолжали работать */
export { CATEGORY_LABELS, CATEGORY_ORDER } from '../library';
export type { NodeGeometry } from '../library';

/** Метаданные элемента для палитры (имя, подпись, категория, описание). */
export interface CatalogItemMeta {
  type: ComponentType;
  name: string;
  shortLabel: string;
  category: (typeof LIBRARY)[number]['category'];
  description: string;
  defaultProps?: CircuitNode['properties'];
}

/**
 * Каталог для палитры — собирается из библиотеки автоматически.
 * Новый элемент, добавленный в library/index.ts, попадает сюда сам.
 */
export const COMPONENT_CATALOG: CatalogItemMeta[] = LIBRARY.map((def) => ({
  type: def.type,
  name: def.name,
  shortLabel: def.shortLabel,
  category: def.category,
  description: def.description,
  defaultProps: def.defaultProps as NodeProperties | undefined,
}));

/**
 * Геометрия любого элемента: спрашиваем у его определения.
 * Неизвестный тип (например, из чужого файла проекта) получит
 * безопасную заглушку — приложение не падает.
 */
export function getNodeGeometry(
  node: Pick<CircuitNode, 'type' | 'properties' | 'icId'>,
  icMap?: Record<string, ICDefinition>
): NodeGeometry {
  const def = getDefinition(node.type);
  if (!def) {
    return { width: 120, height: 60, pins: [] };
  }
  return def.getGeometry(node, icMap);
}
