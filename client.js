window.__ModuleLoader__.load({
  id: 'dsh-camera-button',
  factory(require) {
    const React = require('react');
    const h = React.createElement;

    const NS = 'composerCamera';
    const STYLE_ID = 'dsh-composer-camera-style';

    const dictionaries = {
      zh: {
        button: '拍照',
        denied: '当前会话没有上传图片的权限。',
        unavailable: '当前会话不能添加图片。',
        busy: '消息正在发送，暂时不能添加照片。',
        tooMany: '图片数量超出上限（最多 {count} 张）。',
        tooLarge: '照片太大（上限 {size}）。',
        totalTooLarge: '图片总大小超出上限（上限 {size}）。',
        unsupported: '不支持这种图片格式。',
        failed: '添加照片失败：{message}',
      },
      en: {
        button: 'Take photo',
        denied: 'Image uploads are not allowed in this conversation.',
        unavailable: 'This conversation cannot accept images.',
        busy: 'A message is being sent; adding a photo is temporarily unavailable.',
        tooMany: 'Too many images (at most {count}).',
        tooLarge: 'The photo is too large (limit {size}).',
        totalTooLarge: 'The images are too large in total (limit {size}).',
        unsupported: 'This image format is not supported.',
        failed: 'Could not add the photo: {message}',
      },
    };

    const CSS = [
      '.dsh-composer-camera{position:relative;display:inline-flex;align-items:center;}',
      '.dsh-composer-camera-button{display:grid;place-items:center;flex:none;width:32px;height:32px;padding:0;border:none;border-radius:999px;background:var(--dsw-specific-selector);color:var(--dsw-alias-label-primary);cursor:pointer;}',
      '@media (hover:hover){.dsh-composer-camera-button:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover-solid);}}',
      '.dsh-composer-camera-button:disabled{opacity:.5;cursor:default;}',
      '.dsh-composer-camera-button:focus-visible{outline:2px solid var(--dsw-alias-label-primary-bluish);outline-offset:2px;}',
      '.dsh-composer-camera-picker{position:absolute;left:0;top:0;width:1px;height:1px;margin:0;padding:0;border:0;overflow:hidden;clip-path:inset(50%);opacity:0;pointer-events:none;}',
    ].join('');

    const MAX_PIXELS = 2048 * 2048;

    function scaledSize(width, height, maxPixels) {
      const total = width * height;
      if (total <= maxPixels) return null;
      const scale = Math.sqrt(maxPixels / total);
      return {
        width: Math.max(1, Math.round(width * scale)),
        height: Math.max(1, Math.round(height * scale)),
      };
    }

    function loadBitmap(file) {
      if (typeof createImageBitmap === 'function') return createImageBitmap(file);
      return new Promise((resolve, reject) => {
        const url = URL.createObjectURL(file);
        const image = new Image();
        image.onload = () => {
          URL.revokeObjectURL(url);
          resolve(image);
        };
        image.onerror = () => {
          URL.revokeObjectURL(url);
          reject(new Error('decode failed'));
        };
        image.src = url;
      });
    }

    async function shrinkPhoto(file) {
      if (file.type === 'image/gif' || file.type === 'image/svg+xml') return file;
      let bitmap;
      try {
        bitmap = await loadBitmap(file);
      } catch {
        return file;
      }
      const width = bitmap.width;
      const height = bitmap.height;
      const target = scaledSize(width, height, MAX_PIXELS);
      if (target === null) {
        if (typeof bitmap.close === 'function') bitmap.close();
        return file;
      }
      try {
        const canvas = document.createElement('canvas');
        canvas.width = target.width;
        canvas.height = target.height;
        const context = canvas.getContext('2d');
        if (context === null) return file;
        context.drawImage(bitmap, 0, 0, target.width, target.height);
        const mediaType = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        const blob = await new Promise((resolve) => canvas.toBlob(resolve, mediaType, 0.9));
        if (blob === null) return file;
        return new File([blob], file.name, { type: blob.type, lastModified: Date.now() });
      } catch {
        return file;
      } finally {
        if (typeof bitmap.close === 'function') bitmap.close();
      }
    }

    function formatBytes(bytes) {
      if (typeof bytes !== 'number' || !Number.isFinite(bytes) || bytes <= 0) return '0 B';
      const units = ['B', 'KB', 'MB', 'GB'];
      let value = bytes;
      let unit = 0;
      while (value >= 1024 && unit < units.length - 1) {
        value /= 1024;
        unit += 1;
      }
      const digits = unit === 0 ? 0 : value >= 10 ? 0 : 1;
      return value.toFixed(digits) + ' ' + units[unit];
    }

    function CameraIcon() {
      return h('svg', {
        viewBox: '0 0 24 24',
        width: 18,
        height: 18,
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.5,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': true,
        focusable: false,
      },
        h('path', { d: 'M4 8.25A2.25 2.25 0 0 1 6.25 6h1.2a1 1 0 0 0 .83-.45l.7-1.05a1 1 0 0 1 .83-.45h4.38a1 1 0 0 1 .83.45l.7 1.05a1 1 0 0 0 .83.45h1.2A2.25 2.25 0 0 1 20 8.25v8A2.25 2.25 0 0 1 17.75 18.5H6.25A2.25 2.25 0 0 1 4 16.25z' }),
        h('circle', { cx: 12, cy: 12.25, r: 3.5 }),
        h('circle', { cx: 17.2, cy: 9.3, r: 0.75, fill: 'currentColor', stroke: 'none' }),
      );
    }

    function CameraButton(props) {
      const {
        t,
        sessionId,
        inputActions,
        useInput,
        useAccess,
        useProjection,
        useSession,
        conversation,
        sessions,
      } = props;
      const phase = useInput((state) => state.phase);
      const attachmentIds = useInput((state) => state.attachmentIds);
      const allowed = useAccess('fileUploads/upload') !== false;
      const imageLimits = useProjection('imageLimits');
      const subagent = useSession((state) => state.subagent) ?? null;
      const acceptsImages = subagent === null || subagent.address.mode === 'continuable';
      const busy = phase === 'adjudicating' || phase === 'submitting' || phase === 'sending';
      const pickerRef = React.useRef(null);
      const disabled = !allowed || !acceptsImages;

      const noticeFor = (level, key, vars) => {
        let scope;
        try {
          scope = sessions.scope(sessionId);
        } catch {
          scope = undefined;
        }
        if (scope === undefined) return;
        let shell;
        try {
          shell = conversation.input.for(scope);
        } catch {
          shell = undefined;
        }
        if (shell === undefined) return;
        shell.notify(level, t(key, vars));
      };

      const addPhoto = (file) => {
        if (!allowed) {
          noticeFor('error', 'denied');
          return;
        }
        if (!acceptsImages) {
          noticeFor('error', 'unavailable');
          return;
        }
        if (busy) {
          noticeFor('error', 'busy');
          return;
        }
        if (imageLimits !== undefined) {
          const mediaTypes = imageLimits.mediaTypes;
          if (mediaTypes.length > 0 && !mediaTypes.includes(file.type)) {
            noticeFor('error', 'unsupported');
            return;
          }
          let drafts = [];
          try {
            drafts = conversation.resolveDraftAttachments(attachmentIds);
          } catch {
            drafts = [];
          }
          const images = drafts.filter((item) => item.kind === 'image');
          if (images.length + 1 > imageLimits.maxImagesPerMessage) {
            noticeFor('error', 'tooMany', { count: imageLimits.maxImagesPerMessage });
            return;
          }
          if (file.size > imageLimits.maxImageBytes) {
            noticeFor('error', 'tooLarge', { size: formatBytes(imageLimits.maxImageBytes) });
            return;
          }
          const total = images.reduce((sum, item) => sum + item.file.size, 0) + file.size;
          if (total > imageLimits.maxMessageImageBytes) {
            noticeFor('error', 'totalTooLarge', { size: formatBytes(imageLimits.maxMessageImageBytes) });
            return;
          }
        }
        let created;
        try {
          created = conversation.createDrafts(sessionId, [file], acceptsImages && subagent === null);
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error);
          noticeFor('error', 'failed', { message });
          return;
        }
        const ids = created.map((draft) => draft.id);
        let added = false;
        try {
          added = inputActions.addAttachments(ids);
        } catch {
          added = false;
        }
        if (!added) {
          conversation.releaseDraftAttachments(created);
          noticeFor('error', 'busy');
        }
      };

      const onPick = (event) => {
        const input = event.currentTarget;
        const picked = input.files === null ? [] : Array.from(input.files);
        input.value = '';
        if (picked.length === 0) return;
        const pickedFile = picked[0];
        shrinkPhoto(pickedFile).then((file) => addPhoto(file), () => addPhoto(pickedFile));
      };

      const openPicker = () => {
        if (busy) {
          noticeFor('error', 'busy');
          return;
        }
        if (disabled) {
          noticeFor('error', allowed ? 'unavailable' : 'denied');
          return;
        }
        const picker = pickerRef.current;
        if (picker === null) return;
        try {
          picker.click();
        } catch {
          noticeFor('error', 'failed', { message: 'picker' });
        }
      };

      const label = disabled ? t('unavailable') : t('button');
      return h('span', { className: 'dsh-composer-camera' },
        h('button', {
          type: 'button',
          className: 'dsh-composer-camera-button',
          disabled,
          title: label,
          'aria-label': label,
          onClick: (event) => {
            event.preventDefault();
            event.stopPropagation();
            openPicker();
          },
        }, h(CameraIcon)),
        h('input', {
          ref: pickerRef,
          className: 'dsh-composer-camera-picker',
          type: 'file',
          accept: 'image/*',
          capture: 'environment',
          tabIndex: -1,
          'aria-hidden': true,
          onChange: onPick,
        }),
      );
    }

    return {
      inject: ['slots', 'locale', 'conversation', 'sessions'],
      apply(ctx) {
        const conversation = ctx.get('conversation');
        const sessions = ctx.sessions;

        ctx.effect(() => ctx.locale.register(NS, dictionaries), 'composer camera dictionaries');

        ctx.effect(() => {
          if (document.getElementById(STYLE_ID) !== null) return () => {};
          const style = document.createElement('style');
          style.id = STYLE_ID;
          style.textContent = CSS;
          document.head.append(style);
          return () => style.remove();
        }, 'composer camera styles');

        ctx.slots.inject('conversation.input.left', () => ctx.slots.register({
          name: 'conversation.input.left',
          id: 'composer-camera',
          order: 10,
          locale: NS,
          inject: () => ({ conversation, sessions }),
        }, CameraButton));
      },
    };
  },
});
