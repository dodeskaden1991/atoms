export default {
  async fetch(request, env) {
    const streamUrl = 'http://45.84.184.11:5656/audio.mp3';
    const url = new URL(request.url);

    // 1. CORS Preflight
    if (request.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
          'Access-Control-Allow-Headers': '*',
        }
      });
    }

    // Custom headers за Icecast за да изглеждаме като легитимен плейър
    const customHeaders = {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      'Accept': '*/*',
      'Icy-MetaData': '0'
    };

    // 2. Ping проверка
    if (url.searchParams.has('ping')) {
      try {
        const controller = new AbortController();
        // Увеличаваме таймаута на 10 секунди за по-бавни Icecast сървъри
        const timeoutId = setTimeout(() => controller.abort(), 10000);

        // Използваме директен GET без Range хедър, за да отговори Icecast бързо
        const res = await fetch(streamUrl, {
          method: 'GET',
          headers: customHeaders,
          signal: controller.signal
        });
        clearTimeout(timeoutId);

        const isOnline = res.ok || res.status === 206 || res.status === 200;

        return new Response(JSON.stringify({ online: isOnline }), {
          status: 200,
          headers: {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*',
            'Cache-Control': 'no-cache, no-store'
          }
        });
      } catch (e) {
        return new Response(JSON.stringify({ online: false, error: e.message }), {
          status: 200,
          headers: {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*'
          }
        });
      }
    }

    // 3. Излъчване на самия аудио поток
    try {
      const response = await fetch(streamUrl, {
        method: 'GET',
        headers: customHeaders
      });

      if (!response.ok && response.status !== 206) {
        return new Response('Icecast server error: ' + response.status, { 
          status: 502,
          headers: { 'Access-Control-Allow-Origin': '*' }
        });
      }

      // Подготвяме чисти хедъри за браузъра
      const newHeaders = new Headers();
      newHeaders.set('Access-Control-Allow-Origin', '*');
      newHeaders.set('Content-Type', 'audio/mpeg');
      newHeaders.set('Cache-Control', 'no-cache, no-store, must-revalidate');
      newHeaders.set('Pragma', 'no-cache');
      newHeaders.set('Expires', '0');

      return new Response(response.body, {
        status: 200,
        headers: newHeaders,
      });
    } catch (e) {
      return new Response('Stream fetch failed: ' + e.message, { 
        status: 502,
        headers: { 'Access-Control-Allow-Origin': '*' }
      });
    }
  }
};