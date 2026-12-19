const loadLibrary = () => import('@imgly/background-removal');

const buildConfig = (model, onProgress) => ({
    model,
    output: { format: 'image/png' },
    progress: (key, current, total) => {
        if (onProgress) onProgress(key, current, total);
    },
});

export const preloadBackgroundRemoval = async (model) => {
    const { preload } = await loadLibrary();
    return preload(buildConfig(model));
};

export const removeImageBackground = async (blob, model, onProgress) => {
    const { removeBackground } = await loadLibrary();
    return removeBackground(blob, buildConfig(model, onProgress));
};
