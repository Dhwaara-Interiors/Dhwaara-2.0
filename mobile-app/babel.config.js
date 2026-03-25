module.exports = function (api) {
    api.cache(true);
    return {
        presets: ['babel-preset-expo'],
        // No reanimated plugin needed — package removed
    };
};
