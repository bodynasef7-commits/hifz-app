// Adds a build phase to the iOS app target that embeds the TajweedFormer package's
// QuranLabCore.framework and resource bundle (see scripts/ios-embed-quranlab.sh).
const { withXcodeProject } = require('expo/config-plugins');

const NAME = 'Embed TajweedFormer Core';

module.exports = function withQuranLabEmbed(config) {
  return withXcodeProject(config, (cfg) => {
    const project = cfg.modResults;
    const phases = project.hash.project.objects.PBXShellScriptBuildPhase || {};
    const exists = Object.values(phases).some((p) => typeof p === 'object' && p.name === `"${NAME}"`);
    if (!exists) {
      project.addBuildPhase([], 'PBXShellScriptBuildPhase', NAME, project.getFirstTarget().uuid, {
        shellPath: '/bin/sh',
        shellScript: 'bash "${SRCROOT}/../scripts/ios-embed-quranlab.sh"',
      });
    }
    // the script reads the build products folder, which a sandboxed script phase may not
    const configs = project.pbxXCBuildConfigurationSection();
    for (const c of Object.values(configs)) {
      if (typeof c === 'object' && c.buildSettings && c.buildSettings.PRODUCT_NAME) {
        c.buildSettings.ENABLE_USER_SCRIPT_SANDBOXING = 'NO';
      }
    }
    return cfg;
  });
};
