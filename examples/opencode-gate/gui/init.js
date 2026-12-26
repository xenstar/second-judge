const plugin = require("@opencode/plugin");

module.exports = plugin.defineWindow((ctx) => {
  ctx.AddComposerPill({
    id: "secondjudge",
    order: 20,
    show: () => ({
      label: "Second Judge",
      icon: "logo",
      title: "Second Judge gate and advisory checks are enabled",
    }),
  });
});
