type Theme = "dark" | "light";
type ThemePreference = Theme | "";

declare global {
  interface SettingConfig {
    "core.uiConfig": {
      colorScheme: { applications: ThemePreference; interface: ThemePreference };
    };
  }
}

export function registerFoundryThemeShortcut(): void {
  if ((game.release?.generation ?? 0) < 13) return;

  game.keybindings!.register("pneuma-visualtools", "toggleFoundryTheme", {
    name: "Toggle Foundry light and dark mode",
    hint: "Switch Foundry’s interface and application windows between light and dark on this client.",
    editable: [{ key: "KeyY", modifiers: [foundry.helpers.interaction.KeyboardManager.MODIFIER_KEYS.ALT, foundry.helpers.interaction.KeyboardManager.MODIFIER_KEYS.SHIFT] }],
    repeat: false,
    onDown: () => {
      const settings = game.settings!;
      const config = settings.get("core", "uiConfig");
      const current = config.colorScheme.interface || config.colorScheme.applications
        || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
      const next = current === "dark" ? "light" : "dark";
      void settings.set("core", "uiConfig", {
        ...config,
        colorScheme: { applications: next, interface: next },
      }).catch(error => {
        console.error("pneuma-visualtools | Could not change Foundry theme", error);
        ui.notifications?.error("Could not change Foundry theme.");
      });
      return true;
    },
  });
}
