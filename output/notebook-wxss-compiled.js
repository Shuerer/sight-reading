.%%HERESUFFIX%%reader { min-height: 100vh; padding-bottom: calc(%%?130rpx?%% + env(safe-area-inset-bottom)); background: #fbf6ea; color: #354a54; }
.%%HERESUFFIX%%reader-heading { display: flex; align-items: baseline; gap: %%?20rpx?%%; padding: %%?28rpx?%% %%?28rpx?%% %%?8rpx?%%; }
.%%HERESUFFIX%%reader-count { flex-shrink: 0; color: #9c742f; font-size: %%?25rpx?%%; }
.%%HERESUFFIX%%reader-title { font-size: %%?29rpx?%%; font-weight: 600; }
.%%HERESUFFIX%%reader-hint { padding: 0 %%?28rpx?%% %%?20rpx?%%; color: #77776c; font-size: %%?23rpx?%%; }
.%%HERESUFFIX%%reader-message { padding: %%?20rpx?%% %%?28rpx?%%; color: #77776c; font-size: %%?26rpx?%%; }
.%%HERESUFFIX%%reader-sheet { position: relative; width: 100%; }
.%%HERESUFFIX%%reader-image { display: block; width: 100%; }
.%%HERESUFFIX%%score-audio { position: absolute; z-index: 1; min-height: 44px; margin: 0; padding: 0; transform: translateY(-50%); display: flex; align-items: center; justify-content: center; border: 0; border-radius: 0; background: transparent; color: #426d83; font-size: %%?23rpx?%%; line-height: 1.2; }
.%%HERESUFFIX%%score-audio-label { display: flex; align-items: center; justify-content: center; width: 100%; background: #ddebe4; }
.%%HERESUFFIX%%score-audio--active .%%HERESUFFIX%%score-audio-label { background: #426d83; color: #fffdf5; }
.%%HERESUFFIX%%reader-audio-list { margin: %%?4rpx?%% %%?28rpx?%% %%?30rpx?%%; padding: %%?24rpx?%%; border: 1px solid #ded8ca; border-radius: %%?20rpx?%%; background: #fffdf6; }
.%%HERESUFFIX%%reader-audio-heading { margin-bottom: %%?14rpx?%%; font-size: %%?29rpx?%%; font-weight: 600; }
.%%HERESUFFIX%%audio-row { display: flex; width: 100%; align-items: center; justify-content: space-between; gap: %%?20rpx?%%; min-height: 52px; margin: 0; padding: %%?18rpx?%% 0; border-radius: 0; border-bottom: 1px solid #e8e2d6; background: transparent; text-align: left; color: #354a54; }
.%%HERESUFFIX%%audio-name { font-size: %%?28rpx?%%; }
.%%HERESUFFIX%%audio-tempo, .%%HERESUFFIX%%audio-note { color: #77776c; font-size: %%?23rpx?%%; line-height: 1.7; }
.%%HERESUFFIX%%audio-note { margin-top: %%?18rpx?%%; }
.%%HERESUFFIX%%audio-action { flex-shrink: 0; color: #426d83; font-size: %%?27rpx?%%; }
.%%HERESUFFIX%%reader-toolbar { position: fixed; z-index: 3; left: 0; right: 0; bottom: 0; display: flex; align-items: center; padding: %%?12rpx?%% %%?12rpx?%% calc(%%?12rpx?%% + env(safe-area-inset-bottom)); border-top: 1px solid #ded8ca; background: #fffaf0; box-shadow: 0 %%?-4rpx?%% %%?18rpx?%% #354a5410; }
.%%HERESUFFIX%%reader-toolbar wx-button, .%%HERESUFFIX%%reader-picker { flex: 1; min-width: 0; }
.%%HERESUFFIX%%reader-toolbar wx-button, .%%HERESUFFIX%%reader-page-select { display: flex; justify-content: center; align-items: center; min-height: 44px; margin: 0; padding: %%?8rpx?%%; box-sizing: border-box; background: transparent; color: #426d83; font-size: %%?26rpx?%%; }
.%%HERESUFFIX%%reader-toolbar wx-button[disabled] { color: #b0aea5; background: transparent; }
