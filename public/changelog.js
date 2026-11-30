// Release notes are listed newest first. Reconstructed entries use editorial version numbers, not verified release tags.
export const releaseHistory = [
  {
    "version": "2.7.3",
    "en": {
      "title": "Menu animation and icon",
      "changes": [
        "On tablets, the menu now widens and narrows with a short animation, and the menu button uses the same » and « arrows as wide screens instead of the three-line icon.",
        "On phones, the menu list now drops in smoothly. Animations are skipped if your device is set to reduce motion."
      ]
    },
    "ja": {
      "title": "メニューのアニメーションとアイコン",
      "changes": [
        "タブレットでメニューを開閉するとき、短いアニメーションで広がったり縮んだりするようにしました。メニューボタンも、三本線ではなく、広い画面と同じ「»」「«」の矢印にしました。",
        "スマホでは、メニューの一覧がなめらかに降りてくるようにしました。端末が動きを減らす設定のときは、アニメーションを省きます。"
      ]
    }
  },
  {
    "version": "2.7.2",
    "en": {
      "title": "Menu buttons stay in a list",
      "changes": [
        "On short screens such as an iPad in landscape, the companion app, Account, and Settings buttons stay in a vertical list with their names, and the menu spacing is tightened so Administration is still reachable without scrolling."
      ]
    },
    "ja": {
      "title": "メニューのボタンを縦並びのまま表示",
      "changes": [
        "iPadを横向きにしたときなど、画面が低いときでも、別アプリへのリンク・アカウント・設定のボタンを名前付きの縦並びのまま表示します。メニューの間隔を詰めて、管理画面もスクロールせずに押せます。"
      ]
    }
  },
  {
    "version": "2.7.1",
    "en": {
      "title": "Menu fits short screens",
      "changes": [
        "On short screens, the Account, Settings, and companion app buttons at the bottom of the menu become a small row of icons, and menu items sit closer together, so Administration and the other items are reachable without scrolling the menu.",
        "The companion app link now shows its name as a tooltip when only its icon is visible."
      ]
    },
    "ja": {
      "title": "低い画面でもメニューが収まるように",
      "changes": [
        "画面の高さが低いとき、メニュー下部のアカウント・設定・別アプリへのボタンを小さなアイコンの横並びにし、メニュー項目の間隔も詰めました。管理画面などの項目を、メニューをスクロールせずに押せます。",
        "アイコンだけが見えているとき、別アプリへのリンクにマウスを乗せると名前が表示されるようにしました。"
      ]
    }
  },
  {
    "version": "2.7.0",
    "en": {
      "title": "Collapsible menu",
      "changes": [
        "On wide screens, the side menu can be collapsed to an icon bar with the round button on its edge. Your choice is remembered.",
        "On tablets, the menu starts as an icon bar and opens over the page when you tap the button. Tap outside, press Escape, or choose a page to close it.",
        "On phones, the menu is hidden behind a button in the top bar and opens as a list. It closes after you choose a page.",
        "The menu button is hidden during phone practice, as before."
      ]
    },
    "ja": {
      "title": "メニューの開閉",
      "changes": [
        "広い画面では、サイドメニューの端にある丸いボタンで、アイコンだけの細いバーに折りたためます。状態は記憶されます。",
        "タブレットでは、メニューはアイコンだけのバーで始まり、ボタンを押すと画面の上に重ねて開きます。外側をタップするかEscキーを押すか、ページを選ぶと閉じます。",
        "スマホでは、メニューは上のバーのボタンに隠れていて、押すと一覧で開きます。ページを選ぶと自動で閉じます。",
        "スマホの学習中は、これまで通りメニューボタンを表示しません。"
      ]
    }
  },
  {
    "version": "2.6.2",
    "en": {
      "title": "Earlier development history",
      "changes": [
        "Expanded the changelog back to the initial vocabulary quizzes, using earlier documentation and conversation records. Entries before v1.9 use reconstructed version numbers and are identified as such; release dates are not invented."
      ]
    },
    "ja": {
      "title": "初期の更新履歴を追加",
      "changes": [
        "古い資料と会話の記録をもとに、英単語クイズの初版まで更新履歴を追加しました。v1.9より前は履歴整理用の仮番号として注記し、確認できない公開日は記載していません。"
      ]
    }
  },
  {
    "version": "2.6.1",
    "en": {
      "title": "Administrator revocation notices",
      "changes": [
        "Revoking administrator access sends a private notice with a dedicated dialog title. It appears on a connected visit, including after reconnecting, and stays pending until acknowledged. Learning records are preserved."
      ]
    },
    "ja": {
      "title": "管理者権限の剥奪通知",
      "changes": [
        "管理者権限を剥奪すると、対象者に専用の通知モーダルを表示します。再接続時も通知を取得し、確認するまでサーバーに保持します。学習記録は変更しません。"
      ]
    }
  },
  {
    "version": "2.6.0",
    "en": {
      "title": "Administrator approvals and learner management",
      "changes": [
        "New administrator identities require super administrator approval when the super password is configured; existing grants are preserved. Super administrators can review operation history.",
        "Administrators can send private notices with acknowledgement status and manage learner sessions. Account holders can review and sign out other account sessions.",
        "Learner deletion now has a seven-day suspension period. Super administrators can cancel before the deadline; final deletion then clears server records and connected devices. Records remain during the hold."
      ]
    },
    "ja": {
      "title": "管理者の承認とユーザー管理",
      "changes": [
        "最高管理者パスワードの設定時は、新しい管理者の申請を最高管理者が承認します。既存の権限は維持し、最高管理者向けに操作履歴を追加しました。",
        "個別通知の送信・確認状態の表示と、ログインセッションの管理を追加しました。アカウント利用者は自分の他のセッションをログアウトできます。",
        "学習者の削除前に7日間の利用停止期間を設け、期限前は最高管理者が取り消せます。保留中は記録を保持し、完全削除後に接続した端末の該当記録も削除します。"
      ]
    }
  },
  {
    "version": "2.5.0",
    "en": {
      "title": "Guest-compatible administrator roles",
      "changes": [
        "Administration identifies administrators and super administrators. A separate super administrator password enables revoking and restoring administrator access, including invalidating existing sessions. Accounts remain optional."
      ]
    },
    "ja": {
      "title": "ゲストでも利用できる管理者権限",
      "changes": [
        "管理画面で管理者・最高管理者を識別できます。別の最高管理者パスワードで、他の管理者の権限剥奪・復帰と既存セッションの無効化を行えます。アカウントへのログインは引き続き任意です。"
      ]
    }
  },
  {
    "version": "2.4.0",
    "en": {
      "title": "Four new themes and named defaults",
      "changes": [
        "Added Apricot and Sage light themes, plus Ember and Plum dark themes. The existing defaults are now named Linen (Default) and Forest (Default), with their colors and saved preferences preserved."
      ]
    },
    "ja": {
      "title": "4種類のテーマと標準テーマの名前",
      "changes": [
        "ライトにアプリコット・セージ、ダークにエンバー・プラムを追加しました。標準テーマはリネン（Default）・フォレスト（Default）と名付け、従来の色と保存済みの設定を維持します。"
      ]
    }
  },
  {
    "version": "2.3.1",
    "en": {
      "title": "Sticky Settings close button and calmer category selection",
      "changes": [
        "The Settings close button stays at the top while scrolling; the bottom Close button was removed. Ranking categories use a check mark instead of a filled selection, avoid touch hover highlights, and open without focusing an option."
      ]
    },
    "ja": {
      "title": "設定の閉じるボタンとランキング項目の表示",
      "changes": [
        "設定をスクロールしても右上の閉じるボタンを表示し、最下部の閉じるボタンは削除しました。ランキングの選択中項目は塗りつぶさずチェックで示し、タッチ時のホバー表示と項目への初期フォーカスを抑えました。"
      ]
    }
  },
  {
    "version": "2.3.0",
    "en": {
      "title": "Changelog tab",
      "changes": [
        "Review features and fixes in English or Japanese from the new Changelog tab below Guide. The README now focuses on setup and operation."
      ]
    },
    "ja": {
      "title": "更新履歴タブ",
      "changes": [
        "「説明」の下に「更新履歴」を追加しました。日本語・英語で変更点を確認できます。READMEは導入・運用に必要な内容に整理しました。"
      ]
    }
  },
  {
    "version": "2.2.4",
    "en": {
      "title": "Ranking category picker",
      "changes": [
        "Choose among eight ranking categories using icon buttons. Repeated selections and late responses cannot replace the latest category."
      ]
    },
    "ja": {
      "title": "ランキングの項目選択",
      "changes": [
        "プルダウンをアイコン付きの選択画面に変更しました。連打や応答の順序が入れ替わった場合も、最後に選んだ項目を表示します。"
      ]
    }
  },
  {
    "version": "2.2.3",
    "en": {
      "title": "Roomier administration buttons",
      "changes": [
        "Listing removal has more space for its icon and label. Learner actions adapt to narrow screens."
      ]
    },
    "ja": {
      "title": "管理画面のボタン配置",
      "changes": [
        "ランキングの掲載削除ボタンの幅と余白を調整しました。狭い画面では操作ボタンの配置も切り替わります。"
      ]
    }
  },
  {
    "version": "2.2.2",
    "en": {
      "title": "Version display and update loading",
      "changes": [
        "Settings shows the current app version. Versioned file URLs help load updated files without creating release folders."
      ]
    },
    "ja": {
      "title": "バージョン表示と更新の読み込み",
      "changes": [
        "設定の最下部に現在のバージョンを表示しました。ファイルURLに更新用の識別子を付け、リリース用フォルダを増やさずに更新を読み込みます。"
      ]
    }
  },
  {
    "version": "2.2.1",
    "en": {
      "title": "Account button visibility",
      "changes": [
        "The Account button stays available during mobile practice. Short desktop windows keep account and settings controls accessible."
      ]
    },
    "ja": {
      "title": "アカウントボタンの表示",
      "changes": [
        "スマートフォンで学習中もアカウントボタンを表示します。高さの低い画面でもアカウントと設定を操作しやすくしました。"
      ]
    }
  },
  {
    "version": "2.2.0",
    "en": {
      "title": "Permanent learner deletion",
      "changes": [
        "Administrators can permanently delete a guest or registered learner and their records. Updated devices clear the affected local data when they reconnect."
      ]
    },
    "ja": {
      "title": "学習者の完全削除",
      "changes": [
        "管理者がゲスト・登録済みアカウントと学習記録を完全に削除できるようにしました。対象端末も、更新後のアプリで接続すると該当データを削除します。"
      ]
    }
  },
  {
    "version": "2.1.1",
    "en": {
      "title": "Continue as a guest after account deletion",
      "changes": [
        "Deleting a login account preserves cached names and study records on each device as separate guest records. Account guidance explains cross-device setup."
      ]
    },
    "ja": {
      "title": "アカウント削除後のゲスト移行",
      "changes": [
        "ログイン用アカウントを削除した後も、各端末の名前と保存済み記録をゲストとして引き継ぎます。別端末で利用する際の案内も追加しました。"
      ]
    }
  },
  {
    "version": "2.1.0",
    "en": {
      "title": "Account administration",
      "changes": [
        "Administrators can search login IDs, identify registered accounts, reset passwords, and delete login accounts. Recovery codes were retired."
      ]
    },
    "ja": {
      "title": "アカウント管理",
      "changes": [
        "管理者がログインIDで検索し、登録状況の確認・パスワードの再設定・ログイン用アカウントの削除を行えるようにしました。復元コードは廃止しました。"
      ]
    }
  },
  {
    "version": "2.0.2",
    "en": {
      "title": "Guest record transfer",
      "changes": [
        "Account management always shows the guest-transfer action. A successful transfer retires the separate guest profile and removes acknowledged guest records from the device."
      ]
    },
    "ja": {
      "title": "ゲスト記録の引き継ぎ",
      "changes": [
        "アカウント画面にゲスト記録の引き継ぎ操作を常に表示します。引き継ぎの完了後は、別のゲスト情報と引き継ぎ済みの端末内記録を削除します。"
      ]
    }
  },
  {
    "version": "2.0.1",
    "en": {
      "title": "Compact mobile practice",
      "changes": [
        "Navigation is hidden during quizzes and flashcards to leave more room for questions. Account and Settings remain available."
      ]
    },
    "ja": {
      "title": "スマートフォンの学習画面",
      "changes": [
        "クイズ・単語カードの学習中はナビゲーションを隠し、問題を表示する領域を広げました。アカウントと設定は引き続き利用できます。"
      ]
    }
  },
  {
    "version": "2.0.0",
    "en": {
      "title": "Accounts and cross-device sync",
      "changes": [
        "Optional login IDs and passwords let you study with the same account on multiple devices. Ranking display names remain separate, and guest records can be transferred."
      ]
    },
    "ja": {
      "title": "アカウントと端末間の同期",
      "changes": [
        "ID・パスワードでアカウントを作成し、別端末でも同じ記録を利用できるようにしました。ランキング名は別に設定でき、ゲスト記録も引き継げます。"
      ]
    }
  },
  {
    "version": "1.22.7",
    "en": {
      "title": "Clearer typing-quiz answers",
      "changes": [
        "Correct English answers are larger, with balanced pronunciation text and speaker buttons. The answer label appears above the word."
      ]
    },
    "ja": {
      "title": "入力クイズの正解表示",
      "changes": [
        "正しい英単語を大きく表示し、発音記号・再生ボタンとのバランスを調整しました。「正しい答え」のラベルは上に表示します。"
      ]
    }
  },
  {
    "version": "1.22.6",
    "en": {
      "title": "Balanced distractor details",
      "changes": [
        "The English word, pronunciation, and speaker button below each distractor use consistent compact sizes."
      ]
    },
    "ja": {
      "title": "ダミー解答の表示サイズ",
      "changes": [
        "ダミー解答に表示する英単語・発音記号・再生ボタンの大きさをそろえました。"
      ]
    }
  },
  {
    "version": "1.22.5",
    "en": {
      "title": "Gentler sound timing",
      "changes": [
        "Quiz effects start after a short delay to better match the answer reveal."
      ]
    },
    "ja": {
      "title": "効果音の再生タイミング",
      "changes": [
        "答えの表示に合うよう、クイズの効果音を少し遅らせて再生します。"
      ]
    }
  },
  {
    "version": "1.22.4",
    "en": {
      "title": "Sound playback recovery",
      "changes": [
        "Quiz effects retain a playback fallback when Web Audio is unavailable. The main EN → JP speaker button is smaller."
      ]
    },
    "ja": {
      "title": "効果音の再生修正",
      "changes": [
        "Web Audioが利用できない場合も別の方法で効果音を再生します。EN → JPの再生ボタンも小さくしました。"
      ]
    }
  },
  {
    "version": "1.22.3",
    "en": {
      "title": "Prepared quiz effects",
      "changes": [
        "Sound files are prepared for quicker playback when an answer appears. Background playback stops when leaving the question or opening a dialog."
      ]
    },
    "ja": {
      "title": "クイズの効果音読み込み",
      "changes": [
        "答えの表示時に効果音を再生しやすいよう、事前の読み込みを改善しました。画面の移動やダイアログ表示時には再生を停止します。"
      ]
    }
  },
  {
    "version": "1.22.2",
    "en": {
      "title": "Simpler explanations",
      "changes": [
        "Typing-quiz feedback and the final review no longer repeat the English answer at the start of each explanation."
      ]
    },
    "ja": {
      "title": "解説の重複表示を整理",
      "changes": [
        "入力クイズの解説と終了後の振り返りで、解説の先頭に英単語を重複して表示しないようにしました。"
      ]
    }
  },
  {
    "version": "1.22.1",
    "en": {
      "title": "Loading labels and pronunciation rows",
      "changes": [
        "Edit and Administration have appropriate loading messages. Flashcard backs have a stronger theme tint, and distractors show words, IPA, and speech together."
      ]
    },
    "ja": {
      "title": "読み込み表示と発音欄",
      "changes": [
        "編集・管理画面の読み込みメッセージを修正しました。単語カード裏面の色と、ダミー解答の単語・発音記号・再生の並びも調整しました。"
      ]
    }
  },
  {
    "version": "1.22.0",
    "en": {
      "title": "Quiz pronunciation",
      "changes": [
        "Quizzes include registered pronunciation and manual speech playback. JP → EN reveals pronunciation with the answer and allows 20 seconds; EN → JP remains 15 seconds."
      ]
    },
    "ja": {
      "title": "クイズの発音表示",
      "changes": [
        "クイズに発音記号と読み上げを追加しました。JP → ENは答えと一緒に表示し、制限時間を20秒に変更しました。EN → JPは15秒です。"
      ]
    }
  },
  {
    "version": "1.21.0",
    "en": {
      "title": "Persistent clears and publication",
      "changes": [
        "Set clears survive edits to the same set. A publication switch controls whether a set is available to everyone or only administrators."
      ]
    },
    "ja": {
      "title": "クリア記録の保持と公開設定",
      "changes": [
        "同じセットの問題を編集しても、クリア記録を維持します。セットを公開するか、管理者だけに表示するかを切り替えられるようにしました。"
      ]
    }
  },
  {
    "version": "1.20.2",
    "en": {
      "title": "Inline pronunciation editing",
      "changes": [
        "Pronunciation formatting is visible in the input itself. The separate preview was removed."
      ]
    },
    "ja": {
      "title": "発音記号のプレビュー整理",
      "changes": [
        "入力欄で発音記号の書式を確認できるため、別のプレビュー表示を削除しました。"
      ]
    }
  },
  {
    "version": "1.20.1",
    "en": {
      "title": "Simpler italic controls",
      "changes": [
        "The palette toggle is the single control for italic input. Selection-based formatting and its keyboard shortcut were removed."
      ]
    },
    "ja": {
      "title": "斜体操作の整理",
      "changes": [
        "パレットの斜体入力ボタンに操作を統一し、選択範囲を斜体にする操作とショートカットを削除しました。"
      ]
    }
  },
  {
    "version": "1.20.0",
    "en": {
      "title": "Italic input mode",
      "changes": [
        "A Shift-style palette toggle applies italics to new pronunciation characters. Regular and italic text appear directly in the editor."
      ]
    },
    "ja": {
      "title": "斜体入力モード",
      "changes": [
        "Shiftキーのように切り替えて、発音記号を斜体で入力できるようにしました。入力欄にも通常の文字と斜体を反映します。"
      ]
    }
  },
  {
    "version": "1.19.0",
    "en": {
      "title": "Per-character pronunciation formatting",
      "changes": [
        "Pronunciation can store regular and italic characters together. Formatting is preserved when saving and transferring word sets."
      ]
    },
    "ja": {
      "title": "発音記号の文字ごとの書式",
      "changes": [
        "発音記号の中に通常の文字と斜体を混在させ、保存やインポート・エクスポートでも書式を引き継げるようにしました。"
      ]
    }
  },
  {
    "version": "1.18.0",
    "en": {
      "title": "Expanded pronunciation palette",
      "changes": [
        "The palette adds dictionary and detailed English notation, with long-press vowel variants. Flashcard backs use a subtler accent tint."
      ]
    },
    "ja": {
      "title": "発音記号パレットの拡充",
      "changes": [
        "辞書などで使う英語の発音記号と細かい表記を追加しました。母音の長押し候補を増やし、単語カード裏面の色も控えめにしました。"
      ]
    }
  },
  {
    "version": "1.17.1",
    "en": {
      "title": "Long-press pronunciation variants",
      "changes": [
        "Hold a vowel to choose accented variants. Slide to a candidate or tap it after opening the choices."
      ]
    },
    "ja": {
      "title": "発音記号の長押し候補",
      "changes": [
        "母音を長押しすると、アクセントなどが付いた候補を選べます。指を滑らせる操作と、候補をタップする操作に対応しました。"
      ]
    }
  },
  {
    "version": "1.17.0",
    "en": {
      "title": "Optional IPA and theme-colored cards",
      "changes": [
        "Word sets support optional pronunciation, displayed in square brackets and included in transfers. Card backs use the selected theme accent."
      ]
    },
    "ja": {
      "title": "発音記号とカードのテーマ色",
      "changes": [
        "単語に任意の発音記号を保存し、角括弧で表示できるようにしました。インポート・エクスポートにも含まれます。カード裏面にテーマのアクセント色を使います。"
      ]
    }
  },
  {
    "version": "1.16.1",
    "en": {
      "title": "Flashcard tap handling",
      "changes": [
        "Tapping visible card text or empty card space flips the card. Speech buttons and swipe gestures remain separate."
      ]
    },
    "ja": {
      "title": "単語カードのタップ修正",
      "changes": [
        "単語やカード内の余白をタップして裏返せるように修正しました。読み上げボタンとスワイプは別の操作として扱います。"
      ]
    }
  },
  {
    "version": "1.16.0",
    "en": {
      "title": "Flashcard speech",
      "changes": [
        "Speaker buttons read English words using available device voices. Changing cards, flipping, or leaving stops speech."
      ]
    },
    "ja": {
      "title": "単語カードの読み上げ",
      "changes": [
        "英単語の横に読み上げボタンを追加しました。端末の音声を使用し、カードの移動・裏返し・画面の移動で停止します。"
      ]
    }
  },
  {
    "version": "1.15.2",
    "en": {
      "title": "Larger set selection",
      "changes": [
        "Before selecting a set, Edit gives more room to the set list and shows a short note beneath the heading."
      ]
    },
    "ja": {
      "title": "編集するセットの選択画面",
      "changes": [
        "セットを選ぶ前の編集画面で、セット一覧を広く表示します。操作案内は見出しの下に短く表示します。"
      ]
    }
  },
  {
    "version": "1.15.1",
    "en": {
      "title": "Compact editor guidance",
      "changes": [
        "The empty editor guidance is smaller and aligned near the top."
      ]
    },
    "ja": {
      "title": "編集画面の案内を縮小",
      "changes": [
        "セット未選択時の案内を小さくし、画面上部に配置しました。"
      ]
    }
  },
  {
    "version": "1.15.0",
    "en": {
      "title": "Shared study charts and calendars",
      "changes": [
        "Administrator learner details include the same charts and calendar as personal Statistics. Each learner's local dates are respected; the Today shortcut was removed."
      ]
    },
    "ja": {
      "title": "管理者向けのグラフとカレンダー",
      "changes": [
        "他の学習者の記録にも、自分の学習記録と同じグラフ・カレンダーを表示します。学習者の現地日付を使用し、「今日」の操作は削除しました。"
      ]
    }
  },
  {
    "version": "1.14.1",
    "en": {
      "title": "Aligned learner actions",
      "changes": [
        "Learner action buttons and status labels align consistently. The Settings shortcut to Edit was removed."
      ]
    },
    "ja": {
      "title": "学習者一覧のボタン配置",
      "changes": [
        "学習者の操作ボタンと状態表示の位置をそろえました。設定にある編集画面へのショートカットを削除しました。"
      ]
    }
  },
  {
    "version": "1.14.0",
    "en": {
      "title": "Flashcard bookmarks and study calendar",
      "changes": [
        "Resume saved flashcard positions, sides, and orders. The study calendar shows daily time, answers, accuracy, and flips."
      ]
    },
    "ja": {
      "title": "単語カードの再開と学習カレンダー",
      "changes": [
        "単語カードの位置・表裏・表示順を保存して再開できます。カレンダーから日別の学習時間・回答数・正答率・カードの回数を確認できます。"
      ]
    }
  },
  {
    "version": "1.13.2",
    "en": {
      "title": "Administrator terminology",
      "changes": [
        "Settings and Guide use consistent administrator-mode wording."
      ]
    },
    "ja": {
      "title": "管理者モードの表記",
      "changes": [
        "設定・認証状態・説明の管理者モードに関する表記を統一しました。"
      ]
    }
  },
  {
    "version": "1.13.1",
    "en": {
      "title": "Import preview consistency",
      "changes": [
        "Old file reads cannot replace newer import previews. Filenames, word details, duplicate-title warnings, and saved-content checks help verify imports."
      ]
    },
    "ja": {
      "title": "インポート内容の確認",
      "changes": [
        "古いファイルの読み込み結果が、新しく選んだファイルのプレビューを上書きしないようにしました。ファイル名・単語の詳細・同名警告と保存内容の確認も追加しました。"
      ]
    }
  },
  {
    "version": "1.13.0",
    "en": {
      "title": "Small difficult-word quizzes",
      "changes": [
        "EN → JP can start with one difficult word by drawing distractors from its original set. Answer positions are balanced within each round."
      ]
    },
    "ja": {
      "title": "少数の苦手単語でのクイズ",
      "changes": [
        "元のセットからダミー解答を補い、苦手単語が1問でもEN → JPを開始できるようにしました。正解の位置もラウンド内で偏りにくくしました。"
      ]
    }
  },
  {
    "version": "1.12.0",
    "en": {
      "title": "Private learning record sync",
      "changes": [
        "Learning records sync for administrator access even when public ranking participation is disabled. Private names can be changed without joining rankings."
      ]
    },
    "ja": {
      "title": "非公開の学習記録の同期",
      "changes": [
        "ランキングに参加しない場合も、管理者が確認できるよう記録を同期します。ランキングに参加せずに名前を変更できます。"
      ]
    }
  },
  {
    "version": "1.11.0",
    "en": {
      "title": "Individual learner statistics",
      "changes": [
        "Administrators can search learners and inspect all eight statistics, including private and removed profiles."
      ]
    },
    "ja": {
      "title": "個人の学習記録の確認",
      "changes": [
        "管理者が学習者を検索し、全8項目の記録を確認できるようにしました。非公開・掲載削除済みの学習者も対象です。"
      ]
    }
  },
  {
    "version": "1.10.0",
    "en": {
      "title": "Ranking moderation",
      "changes": [
        "Administrators can remove listings with custom messages. Learners receive a notice and can rejoin after acknowledging it and changing their name."
      ]
    },
    "ja": {
      "title": "ランキングの管理",
      "changes": [
        "管理者がメッセージを指定して掲載を削除できます。対象者に通知し、確認後に別の名前へ変更すると再参加できます。"
      ]
    }
  },
  {
    "version": "1.9.1",
    "en": {
      "title": "Picker focus fixes",
      "changes": [
        "Committing or dismissing native pickers releases focus. Background updates do not reopen them."
      ]
    },
    "ja": {
      "title": "選択メニューのフォーカス修正",
      "changes": [
        "選択やキャンセルの後にフォーカスを解除し、バックグラウンドの更新でメニューを開き直さないようにしました。"
      ]
    }
  },
  {
    "version": "1.9.0",
    "en": {
      "title": "Eight ranking categories",
      "changes": [
        "Rankings compares the eight learning statistics. Participation is optional, and accuracy rankings require at least 30 answered questions."
      ]
    },
    "ja": {
      "title": "全8項目のランキング",
      "changes": [
        "学習記録の8項目を比較するランキングを追加しました。参加は任意で、正答率は30問以上取り組んだ場合に掲載します。"
      ]
    }
  },
  {
    "version": "1.8.0",
    "reconstructed": true,
    "en": {
      "title": "Theme-consistent modals and completion colors",
      "changes": [
        "Fixed dark-theme selection colors, including Graphite's gold accent, and kept the active palette behind dialogs. Completion books and badges use distinct semantic colors across themes."
      ]
    },
    "ja": {
      "title": "ダークテーマとクリア状態の色",
      "changes": [
        "グラファイトの金色アクセントなど、ダークテーマの選択色を修正しました。モーダル表示時も選択したテーマを維持し、本やクリア状態の色をテーマにかかわらず識別しやすくしました。"
      ]
    }
  },
  {
    "version": "1.7.1",
    "reconstructed": true,
    "en": {
      "title": "Selective learning-data resets",
      "changes": [
        "Added confirmed deletion of clear status, difficult words, favorites, statistics, or all learning data from Settings, with English and Japanese labels."
      ]
    },
    "ja": {
      "title": "学習データを選んで削除",
      "changes": [
        "設定からクリア状況・苦手単語・お気に入り・学習記録・全学習データを選んで削除できるようにしました。確認モーダルと日本語・英語の案内を用意しました。"
      ]
    }
  },
  {
    "version": "1.7.0",
    "reconstructed": true,
    "en": {
      "title": "Administrator access in Settings",
      "changes": [
        "Moved administrator password entry to Settings. Edit and its Guide instructions became visible only after authentication, keeping editing controls out of the ordinary learner experience."
      ]
    },
    "ja": {
      "title": "設定からの管理者認証",
      "changes": [
        "管理者パスワードの入力を設定に移しました。認証後に編集タブと編集用の説明を表示し、通常の学習画面から編集操作を隠すようにしました。"
      ]
    }
  },
  {
    "version": "1.6.1",
    "reconstructed": true,
    "en": {
      "title": "More palettes and filled favorite stars",
      "changes": [
        "Added extra light and dark palettes, filled favorite stars in yellow, and ordered the main tabs as Practice, Statistics, Guide, and Edit before Rankings was introduced."
      ]
    },
    "ja": {
      "title": "テーマの追加とお気に入りの星",
      "changes": [
        "ライト・ダークの追加テーマを用意し、お気に入りの星を黄色で塗りつぶす表示にしました。ランキング追加前のタブ順を学習・学習記録・説明・編集に整えました。"
      ]
    }
  },
  {
    "version": "1.6.0",
    "reconstructed": true,
    "en": {
      "title": "Difficult words, favorites, and search",
      "changes": [
        "Added study collections by set or across sets. Two consecutive misses, skips, or timeouts register a difficult question; three consecutive correct answers in any quiz remove it. Added favorite words and cross-set search, with localized page titles."
      ]
    },
    "ja": {
      "title": "苦手単語・お気に入り・単語検索",
      "changes": [
        "セット別・セット横断で学習できる機能を追加しました。同じ問題の不正解・スキップ・時間切れが2回続くと苦手に登録し、通常セットも含めて3回連続正解すると解除します。お気に入り・横断検索と、言語やタブに合わせたページタイトルにも対応しました。"
      ]
    }
  },
  {
    "version": "1.5.0",
    "reconstructed": true,
    "en": {
      "title": "Learning statistics and editor tools",
      "changes": [
        "Added total and average study time, attempted and correct questions, accuracy, card flips, and current/longest streaks. Averages use study days only. Set creation and transfers moved into authenticated Edit."
      ]
    },
    "ja": {
      "title": "学習記録と編集機能の整理",
      "changes": [
        "総学習時間・学習日のみで割る1日平均・問題数・正解数・正答率・カードをめくった回数・連続日数・最長連続日数を追加しました。作成・インポート・エクスポートは認証後の編集画面にまとめました。"
      ]
    }
  },
  {
    "version": "1.4.1",
    "reconstructed": true,
    "en": {
      "title": "Perfect first-pass clears",
      "changes": [
        "Further restricted clears to a perfect original All round without retries. Updated Guide explanations to match that rule."
      ]
    },
    "ja": {
      "title": "リトライなしの一発クリア",
      "changes": [
        "「すべて」の最初のラウンドで、一度も間違えず全問正解した場合だけをクリアとするようにしました。リトライは対象外とし、説明も更新しました。"
      ]
    }
  },
  {
    "version": "1.4.0",
    "reconstructed": true,
    "en": {
      "title": "Full-set clear requirements",
      "changes": [
        "Restricted set clears to rounds started with All. Short or custom rounds no longer granted the same clear status as a complete set."
      ]
    },
    "ja": {
      "title": "全問出題時だけのクリア判定",
      "changes": [
        "クリア記録の対象を「すべて」を選んで開始したクイズに限定しました。少数の問題やカスタム出題では、セット全体を解いた場合と同じクリア扱いにしません。"
      ]
    }
  },
  {
    "version": "1.3.2",
    "reconstructed": true,
    "en": {
      "title": "Bilingual Guide and wording",
      "changes": [
        "Added a Guide tab between Practice and Edit at that stage. Instructions followed the interface language, and Japanese editor copy was changed to a neutral, lightly polite style."
      ]
    },
    "ja": {
      "title": "説明タブと日本語表記",
      "changes": [
        "当時の学習・編集タブの間に説明タブを追加し、画面の言語に合わせて使い方を表示しました。編集画面の日本語も通常の軽い敬語に整えました。"
      ]
    }
  },
  {
    "version": "1.3.1",
    "reconstructed": true,
    "en": {
      "title": "Direction-specific clear indicators",
      "changes": [
        "Unified the initial book icon color, then distinguished EN → JP, JP → EN, and both-direction clears through color and status indicators."
      ]
    },
    "ja": {
      "title": "出題方向ごとのクリア表示",
      "changes": [
        "本のアイコンの初期色を統一し、EN → JP・JP → EN・両方のクリア状態を色と状態表示で区別するようにしました。"
      ]
    }
  },
  {
    "version": "1.3.0",
    "reconstructed": true,
    "en": {
      "title": "Simpler study screens",
      "changes": [
        "Removed promotional headings and introductory slogans. The word-set list starts near the top of the page, and flashcards expand to keep long meanings readable."
      ]
    },
    "ja": {
      "title": "シンプルな学習画面",
      "changes": [
        "宣伝用の見出しや長い導入文を削除し、単語セットを画面の上寄りに表示しました。単語カードの長い意味も見切れないように表示領域を調整しました。"
      ]
    }
  },
  {
    "version": "1.2.1",
    "reconstructed": true,
    "en": {
      "title": "Retry only missed questions",
      "changes": [
        "Added a results action to retry missed questions rather than restarting the whole set. Later releases refined timing and the clear-status rules."
      ]
    },
    "ja": {
      "title": "間違えた問題のリトライ",
      "changes": [
        "クイズ終了後に、間違えた問題だけをやり直せるようにしました。制限時間やクリア条件は、その後の更新でも調整しています。"
      ]
    }
  },
  {
    "version": "1.2.0",
    "reconstructed": true,
    "en": {
      "title": "Icons and timed quizzes",
      "changes": [
        "Refreshed SVG icons and reduced lingering selection highlights. Quizzes gained a 15-second question limit with a shrinking, color-changing bar and a seconds display."
      ]
    },
    "ja": {
      "title": "アイコンとクイズの時間制限",
      "changes": [
        "SVGアイコンと選択後に残るハイライトを調整しました。クイズに1問15秒の制限を設け、色が変わりながら減るバーと残り秒数を表示します。"
      ]
    }
  },
  {
    "version": "1.1.1",
    "reconstructed": true,
    "en": {
      "title": "Delete and reorder sets",
      "changes": [
        "Added word-set deletion and saved display ordering in Edit, so shared sets could be maintained as the collection grew."
      ]
    },
    "ja": {
      "title": "セットの削除と並び替え",
      "changes": [
        "編集画面から単語セットを削除し、表示順を保存できるようにしました。セットが増えても一覧を整理できます。"
      ]
    }
  },
  {
    "version": "1.1.0",
    "reconstructed": true,
    "en": {
      "title": "Flashcard study",
      "changes": [
        "Added flashcards in both directions. Cards flip on tap and support next/previous swipes; study setup offers original, reverse, or random order."
      ]
    },
    "ja": {
      "title": "単語カードの追加",
      "changes": [
        "両方向の単語カードを追加しました。タップで裏返し、左右のスワイプで前後に移動できます。開始時に登録順・逆順・ランダムを選べます。"
      ]
    }
  },
  {
    "version": "1.0.2",
    "reconstructed": true,
    "en": {
      "title": "A cleaner start and light/dark modes",
      "changes": [
        "Removed the example set and creation controls from Practice, moved transfers out of the study view, and added light/dark appearance. Modal focus styling was reduced."
      ]
    },
    "ja": {
      "title": "学習画面の整理とライト・ダーク",
      "changes": [
        "学習画面のサンプルや作成用ボタンを整理し、インポート・エクスポートを学習画面から移しました。ライト・ダーク表示に対応し、モーダルのフォーカス表示も調整しました。"
      ]
    }
  },
  {
    "version": "1.0.1",
    "reconstructed": true,
    "en": {
      "title": "Shared storage and protected editing",
      "changes": [
        "Added password-protected editing and shared word sets stored in D1 for Cloudflare Workers. Sets could be imported or exported individually as JSON, or together in a ZIP."
      ]
    },
    "ja": {
      "title": "共有保存と編集・入出力",
      "changes": [
        "Cloudflare Workers向けにD1への共有保存と、パスワードで保護した編集機能を用意しました。単語セットをJSONで扱い、複数セットのZIP入出力にも対応しました。"
      ]
    }
  },
  {
    "version": "1.0.0",
    "reconstructed": true,
    "en": {
      "title": "Initial vocabulary quizzes",
      "changes": [
        "Introduced word sets with English words, Japanese meanings, optional explanations, and titles. EN → JP used four choices, while JP → EN accepted a typed English answer.",
        "Study setup offered 5, 10, 15, All, or a custom count, with shuffled questions without repetition and distractors drawn from other entries. English/Japanese interface text, answer sound effects, and a perfect-score confetti celebration were part of the initial feature set."
      ]
    },
    "ja": {
      "title": "英単語クイズの初版",
      "changes": [
        "英単語・日本語の意味・任意の解説・タイトルを持つ単語セットを用意しました。EN → JPは4択、JP → ENは英単語の入力で回答します。",
        "出題数は5・10・15・すべて・カスタムから選び、同じ問題を重複させず、他の単語からダミー解答を用意します。日本語・英語の画面表示、正誤の効果音と全問正解時の紙吹雪も初期の機能に含めました。"
      ]
    }
  }
];
