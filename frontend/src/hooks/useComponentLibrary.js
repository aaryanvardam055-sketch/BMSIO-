import { useCallback, useMemo } from "react";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { IO_DESCRIPTIONS as DEFAULT_DESCRIPTIONS, COMPONENT_TYPES as DEFAULT_TYPES } from "@/data/ioDescriptions";

/**
 * Hook to manage component library (hardcoded + user-imported).
 * User-added components & descriptions are stored in localStorage
 * and merged with the defaults.
 */
export function useComponentLibrary() {
  const [customData, setCustomData] = useLocalStorage("bms-component-library", {
    components: {},   // { "FCU": [...descriptions], "VRF": [...] }
    deletedDefaults: [], // track if user removes a default component
  });

  // Merge: defaults + custom (memoized)
  const allDescriptions = useMemo(() => {
    const merged = { ...DEFAULT_DESCRIPTIONS };
    Object.entries(customData.components).forEach(([comp, descs]) => {
      if (merged[comp]) {
        const existingNames = new Set(merged[comp].map((d) => d.description));
        const newDescs = descs.filter((d) => !existingNames.has(d.description));
        merged[comp] = [...merged[comp], ...newDescs];
      } else {
        merged[comp] = [...descs];
      }
    });
    customData.deletedDefaults.forEach((comp) => {
      delete merged[comp];
    });
    return merged;
  }, [customData]);

  const allComponentTypes = Object.keys(allDescriptions);

  // Add a new component type
  const addComponentType = useCallback((name) => {
    if (!name.trim()) return false;
    const trimmed = name.trim();
    if (allDescriptions[trimmed]) return false; // already exists
    setCustomData((prev) => ({
      ...prev,
      components: { ...prev.components, [trimmed]: [] },
      deletedDefaults: prev.deletedDefaults.filter((d) => d !== trimmed),
    }));
    return true;
  }, [allDescriptions, setCustomData]);

  // Remove a component type (only custom ones, or mark default as deleted)
  const removeComponentType = useCallback((name) => {
    setCustomData((prev) => {
      const newComponents = { ...prev.components };
      delete newComponents[name];
      const isDefault = DEFAULT_TYPES.includes(name);
      return {
        ...prev,
        components: newComponents,
        deletedDefaults: isDefault
          ? [...new Set([...prev.deletedDefaults, name])]
          : prev.deletedDefaults,
      };
    });
  }, [setCustomData]);

  // Restore a deleted default component
  const restoreComponentType = useCallback((name) => {
    setCustomData((prev) => ({
      ...prev,
      deletedDefaults: prev.deletedDefaults.filter((d) => d !== name),
    }));
  }, [setCustomData]);

  // Add descriptions to a component
  const addDescriptions = useCallback((componentName, descriptions) => {
    setCustomData((prev) => {
      const existing = prev.components[componentName] || [];
      const existingNames = new Set([
        ...existing.map((d) => d.description),
        ...(DEFAULT_DESCRIPTIONS[componentName] || []).map((d) => d.description),
      ]);
      const newDescs = descriptions.filter((d) => !existingNames.has(d.description));
      return {
        ...prev,
        components: {
          ...prev.components,
          [componentName]: [...existing, ...newDescs],
        },
      };
    });
  }, [setCustomData]);

  // Remove a single description from a component
  const removeDescription = useCallback((componentName, descriptionText) => {
    setCustomData((prev) => {
      const existing = prev.components[componentName] || [];
      return {
        ...prev,
        components: {
          ...prev.components,
          [componentName]: existing.filter((d) => d.description !== descriptionText),
        },
      };
    });
  }, [setCustomData]);

  // Add a single description manually
  const addSingleDescription = useCallback((componentName, desc) => {
    const allDescs = allDescriptions[componentName] || [];
    if (allDescs.some((d) => d.description === desc.description)) return false;
    setCustomData((prev) => ({
      ...prev,
      components: {
        ...prev.components,
        [componentName]: [...(prev.components[componentName] || []), desc],
      },
    }));
    return true;
  }, [allDescriptions, setCustomData]);

  // Reset all custom data
  const resetToDefaults = useCallback(() => {
    setCustomData({ components: {}, deletedDefaults: [] });
  }, [setCustomData]);

  // Check if a component is custom (not in defaults)
  const isCustomComponent = useCallback((name) => {
    return !DEFAULT_TYPES.includes(name);
  }, []);

  // Check if a description is custom
  const isCustomDescription = useCallback((componentName, descText) => {
    const defaultDescs = DEFAULT_DESCRIPTIONS[componentName] || [];
    return !defaultDescs.some((d) => d.description === descText);
  }, []);

  // Get deleted default component names
  const deletedDefaults = customData.deletedDefaults;

  return {
    allDescriptions,
    allComponentTypes,
    addComponentType,
    removeComponentType,
    restoreComponentType,
    addDescriptions,
    removeDescription,
    addSingleDescription,
    resetToDefaults,
    isCustomComponent,
    isCustomDescription,
    deletedDefaults,
    customData,
  };
}
