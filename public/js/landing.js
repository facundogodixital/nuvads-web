(function () {
  'use strict';

  const root = document.documentElement;
  const canObserve = 'IntersectionObserver' in window;
  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  // Con ?still en la dirección la página se muestra ya armada y sin nada que avance solo: sirve para capturarla.
  const pageParameters = new URLSearchParams(window.location.search);
  const isStillRequested = pageParameters.has('still');
  const isMotionOff = reducedMotionQuery.matches || isStillRequested;
  if (isStillRequested) {
    root.classList.add('is-still');
  }

  // Marca que este script arrancó. El guion del encabezado la mira: si no aparece, muestra la página sin movimiento.
  root.classList.add('is-ready');

  // Si la persona cambia su preferencia de movimiento con la página abierta, se vuelve a cargar en el modo que pidió.
  reducedMotionQuery.addEventListener('change', function () {
    window.location.reload();
  });


  // Marca como activo el elemento del índice pedido y desmarca los demás.
  function setActiveByIndex(elements, activeIndex) {
    elements.forEach(function (element, index) {
      const isActive = index === activeIndex;
      element.classList.toggle('is-active', isActive);

      const isToggleButton = element.tagName === 'BUTTON';
      if (isToggleButton) {
        element.setAttribute('aria-pressed', isActive);
      }
    });
  }


  // Cambia la publicación a la vista: la nueva entra por encima y la anterior queda debajo hasta que termina de entrar.
  // Los controles de las que no se ven quedan fuera del teclado y del lector de pantalla.
  // Si la que entra es un carrusel, arranca desde su primera imagen.
  function swapPanelAndRestartCarousel(panels, nextPanelIndex) {
    panels.forEach(function (panel, panelIndex) {
      const isAlreadyActive = panel.classList.contains('is-active');
      const isNext = panelIndex === nextPanelIndex;
      const isLeaving = isAlreadyActive && !isNext;

      panel.classList.toggle('is-previous', isLeaving);
      panel.classList.toggle('is-active', isNext);
      panel.setAttribute('aria-hidden', !isNext);
      panel.inert = !isNext;

      const isCarouselEntering = isNext && !isAlreadyActive && panel.hasAttribute('data-carousel');
      if (isCarouselEntering) {
        panel.dispatchEvent(new CustomEvent('carousel:restart'));
      }
    });
  }


  // Reproduce un video y avisa si arrancó. Que el navegador no lo deje arrancar solo es esperable:
  // queda su imagen. Cualquier otro error se deja a la vista en la consola.
  function playVideo(video) {
    return video.play().then(function () {
      return true;
    }, function (error) {
      const isAutoplayBlocked = error.name === 'NotAllowedError' || error.name === 'AbortError';
      if (!isAutoplayBlocked) {
        console.warn(error);
      }

      return false;
    });
  }


  // Vuelve a arrancar las animaciones de una escena desde el principio.
  function replayScene(sceneElement) {
    sceneElement.classList.remove('is-playing');
    if (isMotionOff) {
      return;
    }

    sceneElement.getBoundingClientRect();
    sceneElement.classList.add('is-playing');
  }


  // Sigue si un componente está a la vista, para que lo que avanza solo no corra fuera de pantalla.
  function watchVisibility(element, onFirstVisible, onVisibilityChange) {
    const visibility = { isVisible: !canObserve };
    if (!canObserve) {
      if (onFirstVisible) {
        onFirstVisible();
      }

      return visibility;
    }

    let hasBeenVisible = false;
    const visibilityObserver = new IntersectionObserver(function (entries) {
      visibility.isVisible = entries[0].isIntersecting;
      if (onVisibilityChange) {
        onVisibilityChange(visibility.isVisible);
      }

      const isFirstTimeVisible = visibility.isVisible && !hasBeenVisible;
      if (isFirstTimeVisible) {
        hasBeenVisible = true;
        if (onFirstVisible) {
          onFirstVisible();
        }
      }
    }, { threshold: 0.3 });
    visibilityObserver.observe(element);

    return visibility;
  }


  // Un carrusel: avanza solo mientras está a la vista, y se pasa con las flechas o arrastrando con el mouse o el dedo.
  function initCarousels() {
    const carousels = document.querySelectorAll('[data-carousel]');

    carousels.forEach(function (carousel) {
      const track = carousel.querySelector('[data-carousel-track]');
      const slides = Array.from(track.children);
      const dots = Array.from(carousel.querySelectorAll('[data-carousel-dots] i'));
      const countElement = carousel.querySelector('[data-carousel-count]');
      const previousButton = carousel.querySelector('[data-carousel-prev]');
      const nextButton = carousel.querySelector('[data-carousel-next]');
      const slideCount = slides.length;
      const visibility = watchVisibility(carousel);
      let slideIndex = 0;
      let isFirstSlideOnHold = false;
      let hasPersonTakenOver = false;
      let dragPointerId = null;
      let dragStartX = 0;
      let dragDistance = 0;

      function showSlide(nextSlideIndex) {
        slideIndex = (nextSlideIndex + slideCount) % slideCount;
        const trackOffsetPercent = -100 * slideIndex;
        const slideNumber = slideIndex + 1;
        track.style.transform = `translateX(${trackOffsetPercent}%)`;
        setActiveByIndex(dots, slideIndex);
        countElement.textContent = `${slideNumber} / ${slideCount}`;

        // El lector de pantalla recibe solo la imagen que está a la vista.
        slides.forEach(function (slide, index) {
          const isSlideHidden = index !== slideIndex;
          slide.setAttribute('aria-hidden', isSlideHidden);
        });
      }

      // La persona tomó el carrusel: deja de avanzar solo, y avisa hacia arriba por si algo más lo estaba moviendo.
      function takeOver() {
        hasPersonTakenOver = true;
        carousel.dispatchEvent(new CustomEvent('carousel:taken', { bubbles: true }));
      }

      // Al volver a mostrarse, salta a la primera imagen sin deslizar y la deja un turno completo.
      carousel.addEventListener('carousel:restart', function () {
        track.style.transition = 'none';
        showSlide(0);
        track.getBoundingClientRect();
        track.style.transition = '';
        isFirstSlideOnHold = true;
        hasPersonTakenOver = false;
      });

      previousButton.addEventListener('click', function () {
        takeOver();
        showSlide(slideIndex - 1);
      });
      nextButton.addEventListener('click', function () {
        takeOver();
        showSlide(slideIndex + 1);
      });

      // Arrastrar: la tira sigue al cursor y, al soltar, queda en la imagen hacia la que se la llevó.
      carousel.addEventListener('pointerdown', function (event) {
        const isOnButton = event.target.closest('button') !== null;
        const isAlreadyDragging = dragPointerId !== null;
        if (isOnButton || isAlreadyDragging) {
          return;
        }

        dragPointerId = event.pointerId;
        dragStartX = event.clientX;
        dragDistance = 0;
        carousel.setPointerCapture(event.pointerId);
        carousel.classList.add('is-dragging');
      });

      carousel.addEventListener('pointermove', function (event) {
        const isDraggingPointer = event.pointerId === dragPointerId;
        if (!isDraggingPointer) {
          return;
        }

        dragDistance = event.clientX - dragStartX;
        const dragPercent = dragDistance / carousel.clientWidth * 100;
        const isAtFirstEdge = slideIndex === 0 && dragDistance > 0;
        const isAtLastEdge = slideIndex === slideCount - 1 && dragDistance < 0;
        // En las puntas la tira se resiste: se mueve un tercio de lo que se la arrastra.
        const isAtAnEdge = isAtFirstEdge || isAtLastEdge;
        const shownDragPercent = isAtAnEdge ? dragPercent / 3 : dragPercent;
        const trackOffsetPercent = -100 * slideIndex + shownDragPercent;
        track.style.transform = `translateX(${trackOffsetPercent}%)`;
      });

      carousel.addEventListener('pointerup', function (event) {
        const isDraggingPointer = event.pointerId === dragPointerId;
        if (!isDraggingPointer) {
          return;
        }

        dragPointerId = null;
        carousel.classList.remove('is-dragging');

        const minimumDistance = carousel.clientWidth * 0.14;
        const hasDraggedEnough = Math.abs(dragDistance) > minimumDistance;
        const isDraggingToNext = dragDistance < 0;
        const isAtFirstSlide = slideIndex === 0;
        const isAtLastSlide = slideIndex === slideCount - 1;
        const canMove = isDraggingToNext ? !isAtLastSlide : !isAtFirstSlide;
        if (hasDraggedEnough) {
          takeOver();
        }

        const isChangingSlide = hasDraggedEnough && canMove;
        if (!isChangingSlide) {
          showSlide(slideIndex);

          return;
        }

        const draggedSlideIndex = isDraggingToNext ? slideIndex + 1 : slideIndex - 1;
        showSlide(draggedSlideIndex);
      });

      // Un arrastre que se corta (otra ventana, un gesto del sistema) no cambia de imagen.
      carousel.addEventListener('pointercancel', function (event) {
        const isDraggingPointer = event.pointerId === dragPointerId;
        if (!isDraggingPointer) {
          return;
        }

        dragPointerId = null;
        carousel.classList.remove('is-dragging');
        showSlide(slideIndex);
      });

      showSlide(0);
      if (isMotionOff) {
        return;
      }

      window.setInterval(function () {
        const isCarouselShown = carousel.classList.contains('is-active') && visibility.isVisible;
        const isDragging = dragPointerId !== null;
        if (!isCarouselShown || hasPersonTakenOver || isDragging) {
          return;
        }

        if (isFirstSlideOnHold) {
          isFirstSlideOnHold = false;

          return;
        }

        showSlide(slideIndex + 1);
      }, 3000);
    });
  }


  // El hilo: une lo que Nuvads leyó con la publicación que salió de ahí. Pasa solo de una fuente a la otra,
  // y la persona puede elegir cualquiera.
  function initThread() {
    const thread = document.querySelector('[data-thread]');
    if (!thread) {
      return;
    }

    const scenes = [
      { label: 'Lo repiten 13 reseñas', format: 'Imagen', brand: 'Navia Clínica Dental' },
      { label: 'Te lo dicen a menudo', format: 'Carrusel de 5', brand: 'Cauce' },
      { label: 'Lo que mejor te funcionó', format: 'Imagen', brand: 'Sábila' },
      { label: 'Lo sostiene desde hace 42 días', format: 'Imagen', brand: 'Navia Clínica Dental' },
      { label: 'La fecha y tu negocio', format: 'Carrusel de 5', brand: 'Cauce' },
      { label: 'Lo dijiste tú', format: 'Imagen', brand: 'Mura Arquitectura' },
    ];
    const sceneDuration = 7000;
    // Lo que tarda en abrirse la fuente elegida: el hilo sale de la frase cuando ya está en su lugar.
    const openingDuration = 480;

    const stage = thread.querySelector('[data-thread-stage]');
    const path = thread.querySelector('[data-thread-path]');
    const node = thread.querySelector('[data-thread-node]');
    const labelElement = thread.querySelector('[data-thread-label]');
    const formatElement = thread.querySelector('[data-thread-format]');
    const originElement = thread.querySelector('[data-thread-origin]');
    const publicationsFrame = thread.querySelector('[data-thread-pubs]');
    const sources = Array.from(thread.querySelectorAll('[data-thread-source]'));
    const publications = Array.from(thread.querySelectorAll('[data-thread-pub]'));
    const visibility = watchVisibility(thread);
    let sceneIndex = 0;
    let sceneTimer = null;
    let stepTimers = [];

    // Dibuja el hilo desde la frase marcada hasta el nodo, y del nodo a la publicación.
    function drawThreadPath(isAnimated) {
      const isStacked = window.getComputedStyle(path.ownerSVGElement).display === 'none';
      if (isStacked) {
        return;
      }

      const stageBox = stage.getBoundingClientRect();
      const source = sources[sceneIndex];
      const anchor = source.querySelector('[data-thread-anchor]');
      const anchorBox = anchor.getBoundingClientRect();
      const sourceBox = source.getBoundingClientRect();
      const nodeBox = node.getBoundingClientRect();
      const publicationsBox = publicationsFrame.getBoundingClientRect();

      const startX = sourceBox.right - stageBox.left;
      const startY = anchorBox.top + anchorBox.height / 2 - stageBox.top;
      const nodeLeftX = nodeBox.left - stageBox.left;
      const nodeRightX = nodeBox.right - stageBox.left;
      const nodeY = nodeBox.top + nodeBox.height / 2 - stageBox.top;
      const endX = publicationsBox.left - stageBox.left;
      const endY = publicationsBox.top + publicationsBox.height / 2 - stageBox.top;
      const firstBend = (nodeLeftX - startX) / 2;
      const secondBend = (endX - nodeRightX) / 2;

      const pathData = [
        'M', startX, startY,
        'C', startX + firstBend, startY, nodeLeftX - firstBend, nodeY, nodeLeftX, nodeY,
        'M', nodeRightX, nodeY,
        'C', nodeRightX + secondBend, nodeY, endX - secondBend, endY, endX, endY,
      ].join(' ');
      path.setAttribute('d', pathData);

      const canAnimate = isAnimated && !isMotionOff;
      if (!canAnimate) {
        path.style.transition = 'none';
        path.style.strokeDasharray = 'none';

        return;
      }

      const pathLength = path.getTotalLength();
      path.style.transition = 'none';
      path.style.strokeDasharray = pathLength;
      path.style.strokeDashoffset = pathLength;
      path.getBoundingClientRect();
      path.style.transition = 'stroke-dashoffset 0.9s cubic-bezier(0.3, 0.6, 0.2, 1)';
      path.style.strokeDashoffset = 0;
    }

    // La nube late cuando el hilo le llega.
    function pulseNode() {
      node.classList.remove('is-pulsing');
      node.getBoundingClientRect();
      node.classList.add('is-pulsing');
    }

    function showResult(shownSceneIndex) {
      const shownScene = scenes[shownSceneIndex];

      swapPanelAndRestartCarousel(publications, shownSceneIndex);
      formatElement.textContent = shownScene.format;
      originElement.textContent = `${shownScene.brand} · marca de ejemplo`;
    }

    // isChosenByPerson: cuando la persona elige una fuente, la publicación cambia enseguida, sin esperar al hilo.
    function showScene(nextSceneIndex, isChosenByPerson) {
      sceneIndex = nextSceneIndex % scenes.length;
      const shownSceneIndex = sceneIndex;

      // Lo que quedó pendiente del ejemplo anterior ya no corre.
      stepTimers.forEach(window.clearTimeout);
      stepTimers = [];

      setActiveByIndex(sources, shownSceneIndex);
      labelElement.textContent = scenes[shownSceneIndex].label;

      if (isMotionOff) {
        drawThreadPath(false);
        showResult(shownSceneIndex);

        return;
      }

      // El hilo viejo se borra; el nuevo se tiende cuando la fuente terminó de abrirse.
      path.setAttribute('d', '');
      stepTimers.push(window.setTimeout(function () {
        drawThreadPath(true);
      }, openingDuration));
      stepTimers.push(window.setTimeout(pulseNode, openingDuration + 520));

      if (isChosenByPerson) {
        showResult(shownSceneIndex);

        return;
      }

      // Cuando avanza solo, la publicación entra cuando el hilo ya pasó por la nube.
      stepTimers.push(window.setTimeout(function () {
        showResult(shownSceneIndex);
      }, openingDuration + 700));
    }

    function scheduleNextScene() {
      window.clearTimeout(sceneTimer);
      if (isMotionOff) {
        return;
      }

      sceneTimer = window.setTimeout(function () {
        if (visibility.isVisible) {
          showScene(sceneIndex + 1, false);
        }
        scheduleNextScene();
      }, sceneDuration);
    }

    // Cuando la persona elige una fuente o toma un carrusel, el hilo deja de avanzar solo.
    function stopAdvancingAlone() {
      thread.classList.add('is-manual');
      window.clearTimeout(sceneTimer);
    }

    sources.forEach(function (source, sourceIndex) {
      source.style.setProperty('--step-duration', `${sceneDuration}ms`);
      source.addEventListener('click', function () {
        stopAdvancingAlone();

        const isAlreadyShown = sourceIndex === sceneIndex;
        if (!isAlreadyShown) {
          showScene(sourceIndex, true);
        }
      });
    });
    thread.addEventListener('carousel:taken', stopAdvancingAlone);

    window.addEventListener('resize', function () {
      drawThreadPath(false);
    });
    window.addEventListener('load', function () {
      drawThreadPath(false);
    });
    // Si las letras cargan después, las cajas cambian de tamaño y el hilo se vuelve a tender.
    const canWaitForFonts = Boolean(document.fonts && document.fonts.ready);
    if (canWaitForFonts) {
      document.fonts.ready.then(function () {
        drawThreadPath(false);
      });
    }

    setActiveByIndex(sources, 0);
    showResult(0);
    drawThreadPath(false);
    scheduleNextScene();
  }


  // La mesa de lectura: va leyendo cada fuente, y lo que encuentra se suma a lo que se lleva al cerebro.
  function initDesk() {
    const desk = document.querySelector('[data-desk]');
    if (!desk) {
      return;
    }

    const strip = desk.querySelector('[data-desk-strip]');
    const tabs = Array.from(desk.querySelectorAll('[data-desk-tab]'));
    const pages = Array.from(desk.querySelectorAll('[data-desk-page]'));
    const finds = Array.from(desk.querySelectorAll('[data-find]'));
    const countElement = desk.querySelector('[data-desk-count]');
    const readingDuration = 5000;
    const readSourceIndexes = [];
    let sourceIndex = 0;
    let readTimer = null;
    let advanceTimer = null;
    let hasShownASource = false;
    let hasPersonChosen = false;

    function getFindSourceIndex(find) {
      return Number(find.getAttribute('data-find'));
    }

    // Marca la fuente como leída y suma lo que encontró en ella.
    function markSourceAsRead(readSourceIndex) {
      const isAlreadyRead = readSourceIndexes.indexOf(readSourceIndex) !== -1;
      if (isAlreadyRead) {
        return;
      }

      readSourceIndexes.push(readSourceIndex);
      tabs[readSourceIndex].classList.add('is-read');
      finds.forEach(function (find) {
        const isFromThisSource = getFindSourceIndex(find) === readSourceIndex;
        if (isFromThisSource) {
          find.classList.remove('is-pending');
        }
      });
      countElement.textContent = readSourceIndexes.length;
    }

    // readingDelay: cuánto tarda en darla por leída. Cuando la elige la persona, es más corto.
    function showSource(nextSourceIndex, readingDelay) {
      // La fuente que se deja queda leída, aunque la persona haya pasado rápido por ella.
      window.clearTimeout(readTimer);
      if (hasShownASource) {
        markSourceAsRead(sourceIndex);
      }
      hasShownASource = true;

      sourceIndex = nextSourceIndex % tabs.length;
      setActiveByIndex(tabs, sourceIndex);
      setActiveByIndex(pages, sourceIndex);
      replayScene(pages[sourceIndex]);

      // Lo que salió de la fuente elegida queda señalado entre todo lo que se lleva al cerebro.
      finds.forEach(function (find) {
        const isFromShownSource = getFindSourceIndex(find) === sourceIndex;
        find.classList.toggle('is-current', isFromShownSource);
      });

      // En el teléfono las fuentes van en una tira: la elegida se trae a la vista sin mover la página.
      const isStripScrollable = strip.scrollWidth > strip.clientWidth;
      if (isStripScrollable) {
        const stripScrollLeft = tabs[sourceIndex].offsetLeft - 16;
        const stripScrollBehavior = isMotionOff ? 'auto' : 'smooth';
        strip.scrollTo({ left: stripScrollLeft, behavior: stripScrollBehavior });
      }

      const shownSourceIndex = sourceIndex;
      readTimer = window.setTimeout(function () {
        markSourceAsRead(shownSourceIndex);
      }, readingDelay);
    }

    tabs.forEach(function (tab, tabIndex) {
      tab.style.setProperty('--step-duration', `${readingDuration}ms`);
      tab.addEventListener('click', function () {
        hasPersonChosen = true;
        window.clearInterval(advanceTimer);
        desk.classList.add('is-manual');
        showSource(tabIndex, 900);
      });
    });

    const canReadAlone = canObserve && !isMotionOff;
    if (!canReadAlone) {
      tabs.forEach(function (tab, tabIndex) {
        markSourceAsRead(tabIndex);
      });
      showSource(0, 0);

      return;
    }

    // Arranca vacía y empieza a leer cuando la mesa entra en pantalla, salvo que la persona ya haya elegido una fuente.
    finds.forEach(function (find) {
      find.classList.add('is-pending');
    });
    countElement.textContent = 0;

    const visibility = watchVisibility(desk, function () {
      if (hasPersonChosen) {
        return;
      }

      showSource(0, 2400);
      advanceTimer = window.setInterval(function () {
        if (visibility.isVisible) {
          showSource(sourceIndex + 1, 2400);
        }
      }, readingDuration);
    });
  }


  // El taller: la misma idea en cada formato y, en la imagen, en cada estilo.
  function initStudio() {
    const studio = document.querySelector('[data-studio]');
    if (!studio) {
      return;
    }

    const stage = studio.querySelector('[data-studio-stage]');
    const panels = Array.from(studio.querySelectorAll('[data-studio-panel]'));
    const formatButtons = Array.from(studio.querySelectorAll('[data-studio-format]'));
    const styleButtons = Array.from(studio.querySelectorAll('[data-studio-style]'));
    const details = Array.from(studio.querySelectorAll('[data-studio-detail]'));
    const video = studio.querySelector('[data-studio-video]');
    const panelKeys = panels.map(function (panel) {
      return panel.getAttribute('data-studio-panel');
    });
    let formatKey = 'image';
    let styleIndex = 0;
    let styleTimer = null;
    let hasPersonChosen = false;
    let isStudioVisible = true;

    // El video corre solo si está elegido y el taller está a la vista: fuera de pantalla no sigue sonando.
    function syncVideo() {
      const canPlay = formatKey === 'film' && isStudioVisible;
      if (canPlay) {
        playVideo(video);
      } else {
        video.pause();
      }
    }

    function showCurrentPanel() {
      const isImageFormat = formatKey === 'image';
      const panelKey = isImageFormat ? `style-${styleIndex}` : formatKey;

      swapPanelAndRestartCarousel(panels, panelKeys.indexOf(panelKey));
      stage.setAttribute('data-format', formatKey);
      details.forEach(function (detail) {
        const isDetailOfFormat = detail.getAttribute('data-studio-detail') === formatKey;
        detail.hidden = !isDetailOfFormat;
      });
      syncVideo();
    }

    formatButtons.forEach(function (formatButton, buttonIndex) {
      formatButton.addEventListener('click', function () {
        hasPersonChosen = true;
        window.clearInterval(styleTimer);
        formatKey = formatButton.getAttribute('data-studio-format');
        setActiveByIndex(formatButtons, buttonIndex);

        const isFilmFormat = formatKey === 'film';
        if (isFilmFormat) {
          video.currentTime = 0;
        }
        showCurrentPanel();
      });
    });

    styleButtons.forEach(function (styleButton, buttonIndex) {
      styleButton.addEventListener('click', function () {
        hasPersonChosen = true;
        window.clearInterval(styleTimer);
        styleIndex = buttonIndex;
        setActiveByIndex(styleButtons, styleIndex);
        showCurrentPanel();
      });
    });

    setActiveByIndex(formatButtons, 0);
    setActiveByIndex(styleButtons, 0);
    showCurrentPanel();
    if (isMotionOff) {
      return;
    }

    // Hasta que la persona elige algo, los estilos van pasando solos mientras el taller está a la vista.
    watchVisibility(studio, function () {
      if (hasPersonChosen) {
        return;
      }

      styleTimer = window.setInterval(function () {
        if (!isStudioVisible) {
          return;
        }

        styleIndex = (styleIndex + 1) % styleButtons.length;
        setActiveByIndex(styleButtons, styleIndex);
        showCurrentPanel();
      }, 4500);
    }, function (isVisible) {
      isStudioVisible = isVisible;
      syncVideo();
    });
  }


  // El sonido de los videos: arrancan en silencio, y cada uno tiene su botón. Suena uno por vez.
  function initSound() {
    const soundButtons = Array.from(document.querySelectorAll('[data-sound]'));

    function setSound(soundButton, isSoundOn) {
      const video = soundButton.parentElement.querySelector('video');
      const labelElement = soundButton.querySelector('[data-sound-label]');

      video.muted = !isSoundOn;
      soundButton.classList.toggle('is-on', isSoundOn);
      soundButton.setAttribute('aria-pressed', isSoundOn);
      // El botón dice lo que pasa al tocarlo.
      labelElement.textContent = isSoundOn ? 'Quitar sonido' : 'Activar sonido';
    }

    soundButtons.forEach(function (soundButton) {
      soundButton.addEventListener('click', function () {
        const video = soundButton.parentElement.querySelector('video');
        const isTurningOn = video.muted;

        soundButtons.forEach(function (otherSoundButton) {
          setSound(otherSoundButton, false);
        });
        if (!isTurningOn) {
          return;
        }

        setSound(soundButton, true);
        // Si el video no puede reproducirse, el botón no queda diciendo que suena.
        playVideo(video).then(function (hasStarted) {
          if (!hasStarted) {
            setSound(soundButton, false);
          }
        });
      });
    });
  }


  // Duplica las publicaciones de cada tira, para que el desplazamiento no tenga corte.
  // Las copias son solo para la vista: no se leen ni reciben foco.
  function initMarquees() {
    const tracks = document.querySelectorAll('[data-marquee] .marquee__track, .drift__track');

    tracks.forEach(function (track) {
      const items = Array.from(track.children);

      items.forEach(function (item) {
        const itemCopy = item.cloneNode(true);
        itemCopy.setAttribute('aria-hidden', 'true');
        itemCopy.inert = true;
        track.appendChild(itemCopy);
      });
    });
  }


  // Lo que se mueve al llegar: títulos que se descubren, tarjetas en orden y bloques que aparecen.
  function initEntrances() {
    const canAnimate = canObserve && !isMotionOff;
    if (!canAnimate) {
      return;
    }

    document.querySelectorAll('[data-stagger]').forEach(function (group) {
      Array.from(group.children).forEach(function (child, childIndex) {
        child.style.setProperty('--stagger-index', childIndex);
      });
    });

    const entranceObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) {
          return;
        }

        entry.target.classList.add('is-in');
        entranceObserver.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -10% 0px' });

    // Un título que todavía está recortado no tiene área visible y el navegador no lo da por llegado:
    // se mira a su contenedor y, cuando llega, se descubre el título.
    const sweepObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) {
          return;
        }

        entry.target.querySelectorAll(':scope > [data-sweep]').forEach(function (title) {
          title.classList.add('is-in');
        });
        sweepObserver.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -10% 0px' });

    root.classList.add('has-motion');
    document.querySelectorAll('[data-reveal], [data-stagger]').forEach(function (element) {
      entranceObserver.observe(element);
    });
    document.querySelectorAll('[data-sweep]').forEach(function (title) {
      const isInHero = title.closest('.hero') !== null;
      if (!isInHero) {
        sweepObserver.observe(title.parentElement);
      }
    });

    // La apertura no espera a ningún observador: entra apenas carga, un cuadro después de quedar escondida.
    window.requestAnimationFrame(function () {
      window.requestAnimationFrame(function () {
        root.classList.add('is-loaded');
        document.querySelectorAll('.hero [data-sweep]').forEach(function (heroLine) {
          heroLine.classList.add('is-in');
        });
      });
    });
  }


  // Las escenas y los videos solo corren mientras están a la vista, y las escenas arrancan desde el principio.
  function initVisibleLoops() {
    const canPlayLoops = canObserve && !isMotionOff;
    if (!canPlayLoops) {
      return;
    }

    const loopObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        entry.target.classList.toggle('is-playing', entry.isIntersecting);
      });
    }, { threshold: 0.4 });

    const videoObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          playVideo(entry.target);
        } else {
          entry.target.pause();
        }
      });
    }, { threshold: 0.25 });

    document.querySelectorAll('[data-loop]').forEach(function (loop) {
      loopObserver.observe(loop);
    });
    document.querySelectorAll('[data-autoplay]').forEach(function (autoplayVideo) {
      videoObserver.observe(autoplayVideo);
    });
  }


  // La barra de arriba: toma fondo al bajar, marca la sección en la que estás y cuánto llevas recorrido.
  function initScrollState() {
    const nav = document.querySelector('[data-nav]');
    const progress = document.querySelector('[data-nav-progress]');
    const navLinks = Array.from(document.querySelectorAll('[data-nav-links] a'));
    const sections = navLinks.map(function (navLink) {
      return document.querySelector(navLink.getAttribute('href'));
    });
    let isFramePending = false;

    function updateScrollState() {
      isFramePending = false;

      const scrollTop = window.scrollY;
      const scrollableHeight = root.scrollHeight - window.innerHeight;
      const scrollProgress = scrollableHeight > 0 ? scrollTop / scrollableHeight : 0;
      const readingLine = window.innerHeight * 0.4;

      nav.classList.toggle('is-scrolled', scrollTop > 24);
      progress.style.transform = `scaleX(${scrollProgress})`;

      // Una sección está activa mientras la línea de lectura cae dentro de ella, no después.
      navLinks.forEach(function (navLink, linkIndex) {
        const sectionBox = sections[linkIndex].getBoundingClientRect();
        const isReadingSection = sectionBox.top <= readingLine && sectionBox.bottom > readingLine;

        navLink.classList.toggle('is-active', isReadingSection);
        if (isReadingSection) {
          navLink.setAttribute('aria-current', 'location');
        } else {
          navLink.removeAttribute('aria-current');
        }
      });
    }

    window.addEventListener('scroll', function () {
      if (isFramePending) {
        return;
      }

      isFramePending = true;
      window.requestAnimationFrame(updateScrollState);
    }, { passive: true });

    updateScrollState();
  }


  // Las aclaraciones del cerebro: una corrección se escribe sola, se guarda y queda en la lista.
  function initMemo() {
    const memo = document.querySelector('[data-memo]');
    const canTypeAlone = memo !== null && !isMotionOff;
    if (!canTypeAlone) {
      return;
    }

    const clarifications = [
      'No atendemos urgencias los domingos.',
      'A los pacientes les hablamos de tú.',
      'No hacemos estética facial. Solo odontología.',
      'Nunca decimos “barato”. Decimos “accesible”.',
    ];
    const textElement = memo.querySelector('[data-memo-text]');
    const listElement = memo.querySelector('[data-memo-list]');
    const maxListedClarifications = 4;
    let clarificationIndex = 0;
    let lastTypedClarification = textElement.textContent;
    let visibility = { isVisible: false };

    function addToList(clarification) {
      const listItem = document.createElement('li');
      listItem.textContent = clarification;
      listElement.insertBefore(listItem, listElement.firstElementChild);

      const hasTooManyListed = listElement.children.length > maxListedClarifications;
      if (hasTooManyListed) {
        listElement.removeChild(listElement.lastElementChild);
      }
    }

    function typeNextClarification() {
      // Fuera de pantalla no escribe: vuelve a intentar un rato después.
      if (!visibility.isVisible) {
        window.setTimeout(typeNextClarification, 1200);

        return;
      }

      const clarification = clarifications[clarificationIndex % clarifications.length];
      let typedLength = 0;

      addToList(lastTypedClarification);
      memo.classList.add('is-typing');
      textElement.textContent = '';

      const typingTimer = window.setInterval(function () {
        typedLength += 1;
        textElement.textContent = clarification.slice(0, typedLength);

        const hasFinishedTyping = typedLength >= clarification.length;
        if (!hasFinishedTyping) {
          return;
        }

        window.clearInterval(typingTimer);
        lastTypedClarification = clarification;
        clarificationIndex += 1;
        window.setTimeout(function () {
          memo.classList.remove('is-typing');
        }, 500);
        window.setTimeout(typeNextClarification, 4200);
      }, 42);
    }

    // Empieza a escribir cuando las aclaraciones entran en pantalla.
    visibility = watchVisibility(memo, function () {
      window.setTimeout(typeNextClarification, 3600);
    });
  }


  // La lista de espera: manda el mail al Worker (src/index.js), que lo guarda en D1, y avisa cómo salió.
  function initWaitlistForms() {
    const forms = document.querySelectorAll('[data-waitlist]');

    forms.forEach(function (form) {
      const note = form.parentElement.querySelector('[data-waitlist-note]');
      const emailInput = form.querySelector('input[name="email"]');
      const submitButton = form.querySelector('button[type="submit"]');

      form.addEventListener('submit', async function (event) {
        event.preventDefault();

        const isEmailValid = emailInput.checkValidity();
        if (!isEmailValid) {
          note.textContent = 'Revisa el email: parece incompleto.';
          emailInput.focus();
          return;
        }

        submitButton.disabled = true;
        note.textContent = 'Anotándote…';

        try {
          const response = await fetch(form.action, { method: 'POST', body: new FormData(form) });
          const isRejectedEmail = response.status === 422;
          if (isRejectedEmail) {
            note.textContent = 'Revisa el email: parece incompleto.';
            emailInput.focus();
            return;
          }
          if (!response.ok) {
            throw new Error(`La lista de espera respondió ${response.status}: ${await response.text()}`);
          }

          form.reset();
          note.textContent = 'Listo, ya estás en la lista. Te avisamos el precio y la fecha de apertura.';
        } catch (error) {
          // Lo que falló queda en la consola; a la persona se le pide que vuelva a probar.
          console.error(error);
          note.textContent = 'No pudimos anotarte. Prueba de nuevo en un momento.';
        } finally {
          submitButton.disabled = false;
        }
      });
    });
  }


  // El selector de colores, abajo a la derecha: cambia el fondo, el acento y los botones de precio.
  // El fondo y el acento elegidos quedan guardados en el navegador. Es una herramienta de revisión.
  function initTuner() {
    const tuner = document.querySelector('[data-tuner]');
    if (!tuner) {
      return;
    }

    const toggle = tuner.querySelector('[data-tuner-toggle]');
    const panel = tuner.querySelector('[data-tuner-panel]');

    function saveChoice(groupName, value) {
      try {
        window.localStorage.setItem(`nuvads-landing-${groupName}`, value);
      } catch (error) {
        // Sin permiso para guardar, la elección vale mientras la página esté abierta.
        console.warn(error);
      }
    }

    tuner.querySelectorAll('[data-tuner-group]').forEach(function (group) {
      const groupName = group.getAttribute('data-tuner-group');
      const attributeName = `data-${groupName}`;
      const buttons = Array.from(group.querySelectorAll('button'));
      const currentValue = root.getAttribute(attributeName) || '';

      buttons.forEach(function (button, buttonIndex) {
        const value = button.getAttribute('data-value');
        const isCurrentValue = value === currentValue;
        if (isCurrentValue) {
          setActiveByIndex(buttons, buttonIndex);
        }

        button.addEventListener('click', function () {
          const isDefaultValue = value === '';
          if (isDefaultValue) {
            root.removeAttribute(attributeName);
          } else {
            root.setAttribute(attributeName, value);
          }

          setActiveByIndex(buttons, buttonIndex);
          const isColorGroup = groupName !== 'pricing';
          if (isColorGroup) {
            saveChoice(groupName, value);
          }
        });
      });
    });

    function setPanelOpen(isOpen) {
      panel.hidden = !isOpen;
      toggle.setAttribute('aria-expanded', isOpen);
    }

    toggle.addEventListener('click', function () {
      const isOpening = panel.hidden;
      setPanelOpen(isOpening);

      // Al abrir, el foco pasa a la opción elegida: el panel está antes que el botón en la página.
      if (isOpening) {
        panel.querySelector('button.is-active').focus();
      }
    });

    tuner.addEventListener('keydown', function (event) {
      const isClosingWithEscape = event.key === 'Escape' && !panel.hidden;
      if (isClosingWithEscape) {
        setPanelOpen(false);
        toggle.focus();
      }
    });
  }


  initMarquees();
  initCarousels();
  initThread();
  initDesk();
  initStudio();
  initEntrances();
  initVisibleLoops();
  initScrollState();
  initMemo();
  initSound();
  initWaitlistForms();
  initTuner();
})();
