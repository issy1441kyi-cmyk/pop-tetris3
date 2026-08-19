/* =====================================
   POP TETRIS!
   COMPLETE VERSION
===================================== */


/* =====================================
   CANVAS
===================================== */

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const nextCanvas = document.getElementById("next");
const nextCtx = nextCanvas.getContext("2d");

const holdCanvas = document.getElementById("hold");
const holdCtx = holdCanvas.getContext("2d");


/* =====================================
   基本設定
===================================== */

const COLS = 10;
const ROWS = 20;
const BLOCK = 30;


/* =====================================
   ボード
===================================== */

const board = Array.from(
    { length: ROWS },
    () => Array(COLS).fill(0)
);


/* =====================================
   テトリミノ
===================================== */

const pieces = [

    // I
    [
        [1, 1, 1, 1]
    ],

    // O
    [
        [2, 2],
        [2, 2]
    ],

    // T
    [
        [0, 3, 0],
        [3, 3, 3]
    ],

    // L
    [
        [4, 0, 0],
        [4, 4, 4]
    ],

    // J
    [
        [0, 0, 5],
        [5, 5, 5]
    ],

    // S
    [
        [0, 6, 6],
        [6, 6, 0]
    ],

    // Z
    [
        [7, 7, 0],
        [0, 7, 7]
    ]
];


const colors = [
    "",
    "#39d9ff",
    "#ffe45e",
    "#c77dff",
    "#ff9f43",
    "#4d96ff",
    "#5ee68a",
    "#ff5c8a"
];


/* =====================================
   ゲーム状態
===================================== */

let piece = null;
let nextPiece = null;
let holdPiece = null;

let pieceX = 0;
let pieceY = 0;

let score = 0;
let lines = 0;
let level = 1;
let combo = 0;

let canHold = true;

let running = false;
let paused = false;
let gameOver = false;
let countdownRunning = false;


/* =====================================
   レベル設定
===================================== */

let levelUpLines = 5;


/* =====================================
   SPEED
===================================== */

let speedMode = "normal";

let dropInterval = 700;
let lastDrop = 0;


/* =====================================
   TIME
===================================== */

let gameStartTime = 0;
let totalGameTime = 0;


/* =====================================
   SPEED BEST
===================================== */

const defaultSpeedBest = {

    normal: {
        score: 0,
        time: 0
    },

    fast: {
        score: 0,
        time: 0
    },

    slow: {
        score: 0,
        time: 0
    }
};


let speedBest =
    JSON.parse(
        localStorage.getItem(
            "popTetrisSpeedBest"
        )
    ) || defaultSpeedBest;


/* =====================================
   ロックディレイ
===================================== */

let lockTimer = null;

let lockMoves = 0;

const MAX_LOCK_MOVES = 4;

const LOCK_DELAY = 500;


/* =====================================
   ハイスコア
===================================== */

let highScore =
    Number(
        localStorage.getItem(
            "popTetrisHighScore"
        )
    ) || 0;


/* =====================================
   7バッグ
===================================== */

let bag = [];


function refillBag() {

    bag = [
        0,
        1,
        2,
        3,
        4,
        5,
        6
    ];


    for (
        let i = bag.length - 1;
        i > 0;
        i--
    ) {

        const j =
            Math.floor(
                Math.random() * (i + 1)
            );


        [
            bag[i],
            bag[j]
        ] =
        [
            bag[j],
            bag[i]
        ];
    }
}


function randomPiece() {

    if (
        bag.length === 0
    ) {

        refillBag();
    }


    const number =
        bag.pop();


    return pieces[number].map(
        row => [...row]
    );
}


/* =====================================
   SOUND
===================================== */

let audioContext = null;

let soundEnabled = true;


function sound(
    frequency,
    duration = 0.08
) {

    if (!soundEnabled) {
        return;
    }


    try {

        if (!audioContext) {

            audioContext =
                new (
                    window.AudioContext ||
                    window.webkitAudioContext
                )();
        }


        const oscillator =
            audioContext.createOscillator();

        const gain =
            audioContext.createGain();


        oscillator.frequency.value =
            frequency;


        oscillator.connect(gain);

        gain.connect(
            audioContext.destination
        );


        gain.gain.setValueAtTime(
            0.06,
            audioContext.currentTime
        );


        gain.gain.exponentialRampToValueAtTime(
            0.001,
            audioContext.currentTime +
            duration
        );


        oscillator.start();


        oscillator.stop(
            audioContext.currentTime +
            duration
        );

    } catch {
        // 音が使えなくてもゲームは動く
    }
}


/* =====================================
   TIME表示
===================================== */

function formatTime(milliseconds) {

    const totalSeconds =
        Math.floor(
            milliseconds / 1000
        );


    const minutes =
        Math.floor(
            totalSeconds / 60
        );


    const seconds =
        totalSeconds % 60;


    return (
        String(minutes).padStart(2, "0") +
        ":" +
        String(seconds).padStart(2, "0")
    );
}


function getCurrentGameTime() {

    if (!gameStartTime) {
        return totalGameTime;
    }


    if (!running || gameOver) {
        return totalGameTime;
    }


    return (
        performance.now() -
        gameStartTime
    );
}


function updateTimer() {

    const timer =
        document.getElementById(
            "timer"
        );


    if (!timer) {
        return;
    }


    timer.textContent =
        formatTime(
            getCurrentGameTime()
        );
}


/* =====================================
   SPEED BEST表示
===================================== */

function updateSpeedBestDisplay() {

    const best =
        speedBest[speedMode];


    document.getElementById(
        "speedBestScore"
    ).textContent =
        best.score;


    document.getElementById(
        "speedBestTime"
    ).textContent =
        best.time > 0
            ? formatTime(best.time)
            : "--:--";
}


/* =====================================
   SPEED BEST保存
===================================== */

function saveSpeedBest() {

    const currentTime =
        getCurrentGameTime();


    const best =
        speedBest[speedMode];


    /*
       スコア最高記録
    */

    if (
        score >
        best.score
    ) {

        best.score =
            score;

        best.time =
            currentTime;

    } else if (

        score === best.score &&
        score > 0 &&
        (
            best.time === 0 ||
            currentTime < best.time
        )

    ) {

        /*
           同じスコアなら
           より速いタイムを記録
        */

        best.time =
            currentTime;
    }


    localStorage.setItem(
        "popTetrisSpeedBest",
        JSON.stringify(speedBest)
    );


    updateSpeedBestDisplay();
}


/* =====================================
   新しいブロック
===================================== */

function newPiece() {

    if (!nextPiece) {

        piece =
            randomPiece();

    } else {

        piece =
            nextPiece;
    }


    nextPiece =
        randomPiece();


    pieceX =
        Math.floor(
            COLS / 2
        ) -
        Math.floor(
            piece[0].length / 2
        );


    pieceY = 0;


    canHold = true;

    lockMoves = 0;


    cancelLockDelay();


    drawNext();


    if (collision()) {

        gameOver = true;

        running = false;


        totalGameTime =
            getCurrentGameTime();


        saveSpeedBest();

        updateHighScore();


        sound(
            100,
            0.4
        );


        showMessage(
            "GAME OVER 💥"
        );
    }
}


/* =====================================
   当たり判定
===================================== */

function collision() {

    for (
        let y = 0;
        y < piece.length;
        y++
    ) {

        for (
            let x = 0;
            x < piece[y].length;
            x++
        ) {

            if (
                !piece[y][x]
            ) {
                continue;
            }


            const newX =
                pieceX + x;

            const newY =
                pieceY + y;


            if (

                newX < 0 ||

                newX >= COLS ||

                newY >= ROWS ||

                (
                    newY >= 0 &&
                    board[newY][newX]
                )

            ) {

                return true;
            }
        }
    }


    return false;
}


/* =====================================
   地面チェック
===================================== */

function isGrounded() {

    pieceY++;


    const grounded =
        collision();


    pieceY--;


    return grounded;
}


/* =====================================
   ロックディレイ
===================================== */

function startLockDelay() {

    if (
        lockTimer !== null
    ) {
        return;
    }


    lockTimer =
        setTimeout(
            () => {

                if (
                    isGrounded()
                ) {

                    merge();

                    clearLines();

                    newPiece();
                }


                lockTimer = null;

                lockMoves = 0;

            },
            LOCK_DELAY
        );
}


function cancelLockDelay() {

    if (
        lockTimer !== null
    ) {

        clearTimeout(
            lockTimer
        );

        lockTimer = null;
    }
}


/* =====================================
   固定
===================================== */

function merge() {

    for (
        let y = 0;
        y < piece.length;
        y++
    ) {

        for (
            let x = 0;
            x < piece[y].length;
            x++
        ) {

            if (
                piece[y][x]
            ) {

                const boardY =
                    pieceY + y;

                const boardX =
                    pieceX + x;


                if (
                    boardY >= 0 &&
                    boardY < ROWS &&
                    boardX >= 0 &&
                    boardX < COLS
                ) {

                    board[boardY][boardX] =
                        piece[y][x];
                }
            }
        }
    }
}


/* =====================================
   ライン消去
===================================== */

function clearLines() {

    let cleared = 0;


    for (
        let y = ROWS - 1;
        y >= 0;
        y--
    ) {

        if (
            board[y].every(
                cell => cell !== 0
            )
        ) {

            board.splice(
                y,
                1
            );


            board.unshift(
                Array(
                    COLS
                ).fill(0)
            );


            cleared++;

            y++;
        }
    }


    if (cleared > 0) {

        lines += cleared;

        combo++;


        const points = [
            0,
            100,
            300,
            500,
            800
        ];


        score +=
            (
                points[cleared] ||
                800
            ) *
            level;


        if (
            combo > 1
        ) {

            score +=
                combo *
                50 *
                level;


            showMessage(
                `${combo} COMBO! 🔥`
            );

        } else {

            showMessage(
                `${cleared} LINE CLEAR! ✨`
            );
        }


        /*
           レベルアップ
        */

        const oldLevel =
            level;


        level =
            Math.floor(
                lines /
                levelUpLines
            ) + 1;


        if (
            level > oldLevel
        ) {

            showMessage(
                `LEVEL UP! ⭐ ${level}`
            );


            sound(
                900,
                0.25
            );
        }


        updateDropSpeed();


        sound(
            600 +
            cleared * 100,
            0.15
        );

    } else {

        combo = 0;
    }


    updateInfo();
}


/* =====================================
   落下速度
===================================== */

function updateDropSpeed() {

    let baseSpeed =
        700 -
        (
            level - 1
        ) * 60;


    if (
        speedMode === "fast"
    ) {

        baseSpeed *= 0.7;
    }


    if (
        speedMode === "slow"
    ) {

        baseSpeed *= 1.4;
    }


    dropInterval =
        Math.max(
            100,
            baseSpeed
        );
}


/* =====================================
   左右移動
===================================== */

function move(dx) {

    if (!piece) {
        return;
    }


    const oldX =
        pieceX;


    pieceX += dx;


    if (
        collision()
    ) {

        pieceX =
            oldX;

        return;
    }


    if (
        isGrounded()
    ) {

        lockMoves++;


        cancelLockDelay();


        if (
            lockMoves <
            MAX_LOCK_MOVES
        ) {

            startLockDelay();

        } else {

            merge();

            clearLines();

            newPiece();

            lockMoves = 0;
        }
    }


    sound(
        250,
        0.04
    );


    updateInfo();
}


/* =====================================
   ソフトドロップ
===================================== */

function drop() {

    if (!piece) {
        return;
    }


    pieceY++;


    if (
        collision()
    ) {

        pieceY--;

        startLockDelay();

        return;
    }


    cancelLockDelay();

    lockMoves = 0;
}


/* =====================================
   ハードドロップ
===================================== */

function hardDrop() {

    if (!piece) {
        return;
    }


    cancelLockDelay();


    let distance = 0;


    while (!collision()) {

        pieceY++;

        distance++;
    }


    pieceY--;


    score +=
        distance * 2;


    merge();

    clearLines();

    newPiece();


    sound(
        350,
        0.1
    );


    updateInfo();
}


/* =====================================
   回転処理
===================================== */

function rotateDirection(direction) {

    if (!piece) {
        return;
    }


    const oldPiece =
        piece.map(
            row => [...row]
        );


    const oldX =
        pieceX;


    /*
       時計回り
    */

    if (
        direction === "right"
    ) {

        piece =
            piece[0].map(
                (_, index) =>
                    piece
                        .map(
                            row =>
                                row[index]
                        )
                        .reverse()
            );

    } else {

        /*
           反時計回り
        */

        piece =
            piece
                .map(
                    row =>
                        [...row]
                )
                .reverse()
                .map(
                    (_, index) =>
                        piece
                            .map(
                                row =>
                                    row[
                                        piece[0].length -
                                        1 -
                                        index
                                    ]
                            )
                );
    }


    /*
       壁キック
    */

    if (
        collision()
    ) {

        const kicks = [
            -1,
            1,
            -2,
            2
        ];


        let success = false;


        for (
            const kick of kicks
        ) {

            pieceX =
                oldX + kick;


            if (
                !collision()
            ) {

                success = true;

                break;
            }
        }


        if (!success) {

            piece =
                oldPiece;

            pieceX =
                oldX;
        }
    }


    /*
       着地中
    */

    if (
        isGrounded()
    ) {

        lockMoves++;


        cancelLockDelay();


        if (
            lockMoves <
            MAX_LOCK_MOVES
        ) {

            startLockDelay();

        } else {

            merge();

            clearLines();

            newPiece();

            lockMoves = 0;
        }
    }


    sound(
        direction === "right"
            ? 550
            : 450,
        0.06
    );


    updateInfo();
}


/* =====================================
   左回転
===================================== */

function rotateLeft() {

    rotateDirection(
        "left"
    );
}


/* =====================================
   右回転
===================================== */

function rotateRight() {

    rotateDirection(
        "right"
    );
}


/* =====================================
   ゴースト
===================================== */

function getGhostY() {

    let ghostY =
        pieceY;


    while (true) {

        let blocked = false;


        for (
            let y = 0;
            y < piece.length;
            y++
        ) {

            for (
                let x = 0;
                x < piece[y].length;
                x++
            ) {

                if (
                    !piece[y][x]
                ) {
                    continue;
                }


                const newX =
                    pieceX + x;

                const newY =
                    ghostY + y + 1;


                if (

                    newY >= ROWS ||

                    (
                        newY >= 0 &&
                        board[newY][newX]
                    )

                ) {

                    blocked = true;

                    break;
                }
            }


            if (blocked) {
                break;
            }
        }


        if (blocked) {
            break;
        }


        ghostY++;
    }


    return ghostY;
}


/* =====================================
   HOLD
===================================== */

function holdCurrentPiece() {

    if (!canHold) {

        showMessage(
            "HOLDは1回だけ！ 📦"
        );


        sound(
            150
        );


        return;
    }


    canHold = false;


    if (
        holdPiece === null
    ) {

        holdPiece =
            piece;


        newPiece();

    } else {

        const temp =
            holdPiece;


        holdPiece =
            piece;


        piece =
            temp;


        pieceX =
            Math.floor(
                COLS / 2
            ) -
            Math.floor(
                piece[0].length / 2
            );


        pieceY = 0;


        cancelLockDelay();

        lockMoves = 0;
    }


    drawHold();


    sound(
        700,
        0.1
    );


    draw();
}


/* =====================================
   ブロック描画
===================================== */

function drawBlock(
    context,
    x,
    y,
    color,
    size
) {

    const px =
        x * size;

    const py =
        y * size;


    /*
       メイン色
    */

    context.fillStyle =
        color;


    context.fillRect(
        px + 1,
        py + 1,
        size - 2,
        size - 2
    );


    /*
       明るいハイライト
    */

    const gradient =
        context.createLinearGradient(
            px,
            py,
            px,
            py + size
        );


    gradient.addColorStop(
        0,
        "rgba(255,255,255,0.45)"
    );


    gradient.addColorStop(
        0.35,
        "rgba(255,255,255,0.12)"
    );


    gradient.addColorStop(
        1,
        "rgba(0,0,0,0.22)"
    );


    context.fillStyle =
        gradient;


    context.fillRect(
        px + 2,
        py + 2,
        size - 4,
        size - 4
    );


    /*
       上の光
    */

    context.fillStyle =
        "rgba(255,255,255,0.5)";


    context.fillRect(
        px + 5,
        py + 4,
        size - 12,
        5
    );


    /*
       枠
    */

    context.strokeStyle =
        "rgba(40,10,60,0.75)";

    context.lineWidth = 2;


    context.strokeRect(
        px + 1,
        py + 1,
        size - 2,
        size - 2
    );
}


/* =====================================
   ゲーム描画
===================================== */

function draw() {

    ctx.clearRect(
        0,
        0,
        canvas.width,
        canvas.height
    );


    /*
       背景
    */

    const background =
        ctx.createLinearGradient(
            0,
            0,
            0,
            canvas.height
        );


    background.addColorStop(
        0,
        "#25113c"
    );


    background.addColorStop(
        1,
        "#12091f"
    );


    ctx.fillStyle =
        background;


    ctx.fillRect(
        0,
        0,
        canvas.width,
        canvas.height
    );


    /*
       グリッド
    */

    ctx.strokeStyle =
        "rgba(255,255,255,0.07)";


    ctx.lineWidth = 1;


    for (
        let x = 0;
        x <= COLS;
        x++
    ) {

        ctx.beginPath();

        ctx.moveTo(
            x * BLOCK,
            0
        );

        ctx.lineTo(
            x * BLOCK,
            canvas.height
        );

        ctx.stroke();
    }


    for (
        let y = 0;
        y <= ROWS;
        y++
    ) {

        ctx.beginPath();

        ctx.moveTo(
            0,
            y * BLOCK
        );

        ctx.lineTo(
            canvas.width,
            y * BLOCK
        );

        ctx.stroke();
    }


    /*
       ゴースト
    */

    if (

        piece &&
        running &&
        !paused &&
        !gameOver

    ) {

        const ghostY =
            getGhostY();


        ctx.globalAlpha =
            0.22;


        for (
            let y = 0;
            y < piece.length;
            y++
        ) {

            for (
                let x = 0;
                x < piece[y].length;
                x++
            ) {

                if (
                    piece[y][x]
                ) {

                    drawBlock(
                        ctx,

                        pieceX + x,
                        ghostY + y,

                        colors[
                            piece[y][x]
                        ],

                        BLOCK
                    );
                }
            }
        }


        ctx.globalAlpha = 1;
    }


    /*
       固定ブロック
    */

    for (
        let y = 0;
        y < ROWS;
        y++
    ) {

        for (
            let x = 0;
            x < COLS;
            x++
        ) {

            if (
                board[y][x]
            ) {

                drawBlock(
                    ctx,

                    x,
                    y,

                    colors[
                        board[y][x]
                    ],

                    BLOCK
                );
            }
        }
    }


    /*
       現在のブロック
    */

    if (piece) {

        for (
            let y = 0;
            y < piece.length;
            y++
        ) {

            for (
                let x = 0;
                x < piece[y].length;
                x++
            ) {

                if (
                    piece[y][x]
                ) {

                    drawBlock(
                        ctx,

                        pieceX + x,
                        pieceY + y,

                        colors[
                            piece[y][x]
                        ],

                        BLOCK
                    );
                }
            }
        }
    }


    /*
       PAUSE
    */

    if (paused) {

        overlay(
            "PAUSED ⏸",
            "Pキーで再開"
        );
    }


    /*
       GAME OVER
    */

    if (gameOver) {

        overlay(
            "GAME OVER 💥",
            "RESTARTを押してね"
        );
    }
}


/* =====================================
   オーバーレイ
===================================== */

function overlay(
    title,
    text
) {

    ctx.fillStyle =
        "rgba(20,5,35,0.78)";


    ctx.fillRect(
        0,
        0,
        canvas.width,
        canvas.height
    );


    ctx.fillStyle =
        "white";


    ctx.textAlign =
        "center";


    ctx.font =
        "bold 30px Arial";


    ctx.fillText(
        title,
        canvas.width / 2,
        canvas.height / 2 - 15
    );


    ctx.font =
        "17px sans-serif";


    ctx.fillText(
        text,
        canvas.width / 2,
        canvas.height / 2 + 25
    );
}


/* =====================================
   NEXT / HOLD
===================================== */

function drawNext() {

    drawPreview(
        nextCtx,
        nextCanvas,
        nextPiece
    );
}


function drawHold() {

    drawPreview(
        holdCtx,
        holdCanvas,
        holdPiece
    );
}


function drawPreview(
    context,
    canvasElement,
    previewPiece
) {

    context.clearRect(
        0,
        0,
        canvasElement.width,
        canvasElement.height
    );


    context.fillStyle =
        "#25113c";


    context.fillRect(
        0,
        0,
        canvasElement.width,
        canvasElement.height
    );


    if (!previewPiece) {
        return;
    }


    const size = 25;


    const offsetX =
        (
            canvasElement.width -
            previewPiece[0].length *
            size
        ) / 2;


    const offsetY =
        (
            canvasElement.height -
            previewPiece.length *
            size
        ) / 2;


    for (
        let y = 0;
        y < previewPiece.length;
        y++
    ) {

        for (
            let x = 0;
            x < previewPiece[y].length;
            x++
        ) {

            if (
                previewPiece[y][x]
            ) {

                drawBlock(
                    context,

                    (
                        offsetX /
                        size
                    ) + x,

                    (
                        offsetY /
                        size
                    ) + y,

                    colors[
                        previewPiece[y][x]
                    ],

                    size
                );
            }
        }
    }
}


/* =====================================
   ハイスコア
===================================== */

function updateHighScore() {

    if (
        score > highScore
    ) {

        highScore =
            score;


        localStorage.setItem(
            "popTetrisHighScore",
            highScore
        );
    }
}


/* =====================================
   情報更新
===================================== */

function updateInfo() {

    updateHighScore();


    document.getElementById(
        "score"
    ).textContent =
        score;


    document.getElementById(
        "level"
    ).textContent =
        level;


    document.getElementById(
        "lines"
    ).textContent =
        lines;


    document.getElementById(
        "combo"
    ).textContent =
        combo;


    document.getElementById(
        "highScore"
    ).textContent =
        highScore;


    updateTimer();

    updateSpeedBestDisplay();
}


/* =====================================
   メッセージ
===================================== */

let messageTimer;


function showMessage(text) {

    const message =
        document.getElementById(
            "message"
        );


    message.textContent =
        text;


    clearTimeout(
        messageTimer
    );


    messageTimer =
        setTimeout(
            () => {

                message.textContent =
                    "";

            },
            1500
        );
}


/* =====================================
   カウントダウン
===================================== */

function countdown() {

    return new Promise(
        resolve => {

            countdownRunning =
                true;


            const message =
                document.getElementById(
                    "message"
                );


            let count = 3;


            message.textContent =
                count;


            sound(
                500
            );


            const timer =
                setInterval(
                    () => {

                        count--;


                        if (
                            count > 0
                        ) {

                            message.textContent =
                                count;


                            sound(
                                500
                            );

                        } else {

                            message.textContent =
                                "GO! 🎉";


                            sound(
                                900,
                                0.15
                            );


                            clearInterval(
                                timer
                            );


                            setTimeout(
                                () => {

                                    message.textContent =
                                        "";


                                    countdownRunning =
                                        false;


                                    resolve();

                                },
                                500
                            );
                        }

                    },
                    700
                );
        }
    );
}


/* =====================================
   START
===================================== */

async function startGame() {

    if (
        countdownRunning
    ) {
        return;
    }


    if (
        gameOver
    ) {

        resetGame();
    }


    running = true;

    paused = false;


    /*
       タイマー開始
    */

    gameStartTime =
        performance.now() -
        totalGameTime;


    await countdown();
}


/* =====================================
   PAUSE
===================================== */

function togglePause() {

    if (

        !running ||
        gameOver ||
        countdownRunning

    ) {

        return;
    }


    if (!paused) {

        totalGameTime =
            getCurrentGameTime();

        paused = true;

        cancelLockDelay();

    } else {

        paused = false;

        gameStartTime =
            performance.now() -
            totalGameTime;

        lastDrop =
            performance.now();
    }


    sound(
        paused
            ? 300
            : 700
    );


    draw();
}


/* =====================================
   リセット
===================================== */

function resetGame() {

    cancelLockDelay();


    for (
        let y = 0;
        y < ROWS;
        y++
    ) {

        board[y].fill(0);
    }


    bag = [];


    score = 0;
    lines = 0;
    level = 1;
    combo = 0;


    holdPiece = null;

    canHold = true;


    gameOver = false;

    paused = false;

    running = true;


    lockMoves = 0;


    totalGameTime = 0;

    gameStartTime =
        performance.now();


    updateDropSpeed();


    nextPiece =
        randomPiece();


    newPiece();


    drawHold();

    updateInfo();

    draw();


    sound(
        800,
        0.1
    );
}


/* =====================================
   キーボード
===================================== */

document.addEventListener(
    "keydown",
    event => {

        const key =
            event.key.toLowerCase();


        /*
           スクロール防止
        */

        if (
            [
                "arrowleft",
                "arrowright",
                "arrowdown",
                "arrowup",
                " ",
                "a",
                "d",
                "s",
                "w",
                "q",
                "e",
                "c"
            ].includes(key)
        ) {

            event.preventDefault();
        }


        /*
           P = PAUSE
        */

        if (
            key === "p"
        ) {

            togglePause();

            return;
        }


        /*
           C = HOLD
        */

        if (
            key === "c"
        ) {

            if (

                running &&
                !paused &&
                !gameOver &&
                !countdownRunning

            ) {

                holdCurrentPiece();
            }


            return;
        }


        if (

            !running ||
            paused ||
            gameOver ||
            countdownRunning

        ) {

            return;
        }


        /*
           A / ←
           左
        */

        if (

            key === "a" ||
            key === "arrowleft"

        ) {

            move(-1);
        }


        /*
           D / →
           右
        */

        if (

            key === "d" ||
            key === "arrowright"

        ) {

            move(1);
        }


        /*
           S / ↓
           ソフトドロップ
        */

        if (

            key === "s" ||
            key === "arrowdown"

        ) {

            drop();

            score++;

            updateInfo();
        }


        /*
           Q
           左回転
        */

        if (
            key === "q"
        ) {

            rotateLeft();
        }


        /*
           W / E / ↑
           右回転
        */

        if (

            key === "w" ||
            key === "e" ||
            key === "arrowup"

        ) {

            rotateRight();
        }


        /*
           SPACE
           ハードドロップ
        */

        if (
            event.key === " "
        ) {

            hardDrop();
        }


        draw();
    }
);


/* =====================================
   STARTボタン
===================================== */

document.getElementById(
    "startButton"
).addEventListener(
    "click",
    startGame
);


/* =====================================
   PAUSE
===================================== */

document.getElementById(
    "pauseButton"
).addEventListener(
    "click",
    togglePause
);


/* =====================================
   RESTART
===================================== */

document.getElementById(
    "restartButton"
).addEventListener(
    "click",
    resetGame
);


/* =====================================
   タイトルSTART
===================================== */

document.getElementById(
    "titleStart"
).addEventListener(
    "click",
    async () => {

        document.getElementById(
            "titleScreen"
        ).style.display =
            "none";


        resetGame();


        running = false;


        await countdown();


        running = true;


        gameStartTime =
            performance.now();


        totalGameTime = 0;
    }
);


/* =====================================
   LEVEL UP設定
===================================== */

document.getElementById(
    "levelUpSelect"
).addEventListener(
    "change",
    event => {

        levelUpLines =
            Number(
                event.target.value
            );


        level =
            Math.floor(
                lines /
                levelUpLines
            ) + 1;


        updateDropSpeed();

        updateInfo();


        showMessage(
            `LEVEL UP: ${levelUpLines}ラインごと！ ⭐`
        );


        sound(
            700
        );
    }
);


/* =====================================
   SPEED設定
===================================== */

document.getElementById(
    "speedSelect"
).addEventListener(
    "change",
    event => {

        speedMode =
            event.target.value;


        updateDropSpeed();


        updateSpeedBestDisplay();


        showMessage(
            `SPEED: ${speedMode.toUpperCase()}`
        );


        sound(
            650
        );
    }
);


/* =====================================
   SOUND設定
===================================== */

document.getElementById(
    "soundSelect"
).addEventListener(
    "change",
    event => {

        soundEnabled =
            event.target.value === "on";


        if (soundEnabled) {

            sound(
                700
            );
        }
    }
);


/* =====================================
   スマホ操作
===================================== */

document.querySelectorAll(
    ".controls button[data-key]"
).forEach(
    button => {

        button.addEventListener(
            "click",
            () => {

                if (

                    !running ||
                    paused ||
                    gameOver ||
                    countdownRunning

                ) {

                    return;
                }


                const key =
                    button.dataset.key;


                if (
                    key === "ArrowLeft"
                ) {

                    move(-1);
                }


                if (
                    key === "ArrowRight"
                ) {

                    move(1);
                }


                if (
                    key === "ArrowDown"
                ) {

                    drop();

                    score++;

                    updateInfo();
                }


                if (
                    key === "ArrowUp"
                ) {

                    rotateRight();
                }


                draw();
            }
        );
    }
);


/* =====================================
   左回転ボタン
===================================== */

document.getElementById(
    "rotateLeftButton"
).addEventListener(
    "click",
    () => {

        if (

            running &&
            !paused &&
            !gameOver &&
            !countdownRunning

        ) {

            rotateLeft();

            draw();
        }
    }
);


/* =====================================
   右回転ボタン
===================================== */

document.getElementById(
    "rotateRightButton"
).addEventListener(
    "click",
    () => {

        if (

            running &&
            !paused &&
            !gameOver &&
            !countdownRunning

        ) {

            rotateRight();

            draw();
        }
    }
);


/* =====================================
   HOLDボタン
===================================== */

document.getElementById(
    "holdButton"
).addEventListener(
    "click",
    () => {

        if (

            running &&
            !paused &&
            !gameOver &&
            !countdownRunning

        ) {

            holdCurrentPiece();
        }
    }
);


/* =====================================
   DROPボタン
===================================== */

document.getElementById(
    "dropButton"
).addEventListener(
    "click",
    () => {

        if (

            running &&
            !paused &&
            !gameOver &&
            !countdownRunning

        ) {

            hardDrop();
        }
    }
);


/* =====================================
   ゲームループ
===================================== */

function gameLoop(time = 0) {

    if (

        running &&
        !paused &&
        !gameOver &&
        !countdownRunning

    ) {

        if (
            time - lastDrop >
            dropInterval
        ) {

            drop();

            lastDrop =
                time;
        }
    }


    updateTimer();


    draw();


    requestAnimationFrame(
        gameLoop
    );
}


/* =====================================
   初期化
===================================== */

refillBag();


nextPiece =
    randomPiece();


newPiece();


drawHold();


updateInfo();


updateDropSpeed();


updateSpeedBestDisplay();


draw();


requestAnimationFrame(
    gameLoop
);