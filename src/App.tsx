import { useState, useEffect, useRef } from "react";

type Step = "start" | "security" | "quiz" | "result";

type FormState = {
  name: string;
  relation: string;
  email: string;
  bday: string;
};

type Question = {
  id: number;
  text: string;
  options: string[];
  correct: string;
};

type AnswerRecord = {
  questionId: number;
  question: string;
  selected: string;
  correct: string;
  isCorrect: boolean;
};

const QUESTIONS: Question[] = [
  { id: 1, text: "Enis'in en sevdiği yemek aşağıdakilerden hangisidir?", options: ["Beyti Sarma", "Hünkar Beğendi", "Kuzu Şiş", "Cağ Kebabı", "Kayseri Mantısı"], correct: "Hünkar Beğendi" },
  { id: 2, text: "Enis'in en çok gitmek istediği ülke aşağıdakilerden hangisidir?", options: ["Polonya", "Fransa", "İtalya", "Yunanistan", "İspanya"], correct: "İtalya" },
  { id: 3, text: "Enis'in en sevdiği dizi aşağıdakilerden hangisidir?", options: ["Aşk-ı Memnu", "The Good Place", "Medcezir", "Muhteşem Yüzyıl", "Sex and the City"], correct: "The Good Place" },
  { id: 4, text: "Enis çocukluğunda en çok hangi oyunu oynadı?", options: ["Sanalika", "Wolfteam", "Metin 2", "Knight Online", "CS:GO"], correct: "Metin 2" },
  { id: 5, text: "Enis'in şarkılarında kendini en çok bulduğu sanatçı kimdir?", options: ["Sibel Can", "Kalben", "Billie Eilish", "Feridun Düzağaç", "Lola Young"], correct: "Kalben" },
  { id: 6, text: "Enis'in hayatta vazgeçmeyeceği kadın kimdir?", options: ["Nesrin Cavadzade", "Hürrem Sultan", "Sibel Can", "Kösem Sultan", "Cansu Dere"], correct: "Sibel Can" },
  { id: 7, text: "Enis'in en sevdiği sarı tonunu barındıran şey aşağıdakilerden hangisidir?", options: ["Limon", "Civciv", "Hardal", "Altın", "Kehribar"], correct: "Civciv" },
  { id: 8, text: "Enis ilkokulu nerede okudu?", options: ["Alaşehir", "Salihli", "Menderes", "Karabağlar", "Bayraklı"], correct: "Karabağlar" },
  { id: 10, text: "Enis aşağıdaki sporlardan hangisini daha önce yapmıştır?", options: ["Trekking", "Bungee Jumping", "Kayak", "Paten", "Sörf"], correct: "Bungee Jumping" },
  { id: 11, text: "Enis hangi içeceğe olan bağımlılığını en son geride bıraktı?", options: ["Kola", "Ayran", "Schweppes", "Exotic", "Meyveli Soda"], correct: "Exotic" },
  { id: 12, text: "Enis aşağıdakilerden hangisini daha önce yaşamamıştır?", options: ["Annesine 'Sana ne' dediği için tokat yemesi", "Ortaokulda arkadaşının kafasında melodika kırması", "Arkadaşlarının kavga edip birbirine tükürmesi ve kovulmaları", "Otobüsten aşağı inerken yuvarlanması", "Engelli rampasında yere düşen kıza güldüğü için azarlanması"], correct: "Otobüsten aşağı inerken yuvarlanması" }
];

export default function App() {
  const [step, setStep] = useState<Step>("start");
  const [form, setForm] = useState<FormState>({
    name: "",
    relation: "",
    email: "",
    bday: "",
  });
  const [currentIdx, setCurrentIdx] = useState<number>(0);
  const [score, setScore] = useState<number>(0);
  const [selectedOpt, setSelectedOpt] = useState<string | null>(null);
  const [error, setError] = useState<string>("");
  const [isSuccess, setIsSuccess] = useState<boolean>(false);
  const [isCompleted, setIsCompleted] = useState<boolean>(false);
  const [timer, setTimer] = useState<number>(15);

  const [answers, setAnswers] = useState<AnswerRecord[]>([]);
  const [securityStartTime, setSecurityStartTime] = useState<number | null>(null);
  const [securityElapsed, setSecurityElapsed] = useState<number | null>(null);
  const [quizStartTime, setQuizStartTime] = useState<number | null>(null);
  const [quizElapsed, setQuizElapsed] = useState<number | null>(null);

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    const blacklisted = JSON.parse(
      localStorage.getItem("umut_diag_blacklist") || "[]"
    ) as string[];

    if (
      localStorage.getItem("umut_diag_v16_done") ||
      (form.email && blacklisted.includes(form.email))
    ) {
      setIsCompleted(true);
    }
  }, [form.email]);

  useEffect(() => {
    if (step === "security" && timer > 0 && !isSuccess) {
      timerRef.current = setInterval(() => {
        setTimer((prev) => prev - 1);
      }, 1000);
    } else if (timer === 0 && step === "security" && !isSuccess) {
      void handleSecurityFail("Süre doldu.");
    }

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [step, timer, isSuccess]);

  const isValidEmail = (email: string): boolean => /\S+@\S+\.\S+/.test(email);

  const getElapsedSeconds = (startTime: number | null): number | null => {
    if (startTime === null) return null;
    return Number(((Date.now() - startTime) / 1000).toFixed(1));
  };

  const buildAnswersText = (list: AnswerRecord[]): string => {
    if (!list.length) return "Henüz soru cevaplanmadı.";

    return list
      .map(
        (a, i) =>
          `${i + 1}. ${a.question}
Seçilen cevap: ${a.selected}
Doğru cevap: ${a.correct}
Sonuç: ${a.isCorrect ? "DOĞRU" : "YANLIŞ"}`
      )
      .join("\n\n-----------------\n\n");
  };

  const sendToFormspree = async ({
    finalPct,
    answerList,
    securitySeconds,
    quizSeconds,
    status,
    failReason,
  }: {
    finalPct: number | null;
    answerList: AnswerRecord[];
    securitySeconds: number | null;
    quizSeconds: number | null;
    status: "completed" | "failed_security";
    failReason?: string;
  }): Promise<void> => {
    const correctCount = answerList.filter((a) => a.isCorrect).length;
    const wrongCount = answerList.filter((a) => !a.isCorrect).length;

    try {
      await fetch("https://formspree.io/f/xlgpqjpr", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          durum: status,
          hata_nedeni: failReason || "",
          isim: form.name,
          yakinlik: form.relation,
          email: form.email,
          dogum_gunu_cevabi: form.bday,
          dogum_gunu_suresi_saniye: securitySeconds,
          quiz_suresi_saniye: quizSeconds,
          dogru_sayisi: correctCount,
          yanlis_sayisi: wrongCount,
          skor_yuzde: finalPct !== null ? `%${finalPct}` : "",
          cevap_detayi: buildAnswersText(answerList),
        }),
      });
    } catch {
      // boş bırakıldı
    }
  };

  const handleBan = (reason: string): void => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
    }

    const blacklisted = JSON.parse(
      localStorage.getItem("umut_diag_blacklist") || "[]"
    ) as string[];

    if (form.email && !blacklisted.includes(form.email)) {
      blacklisted.push(form.email);
      localStorage.setItem("umut_diag_blacklist", JSON.stringify(blacklisted));
    }

    setError(reason);
  };

  const handleSecurityFail = async (reason: string): Promise<void> => {
    const elapsed = getElapsedSeconds(securityStartTime);
    setSecurityElapsed(elapsed);

    await sendToFormspree({
      finalPct: null,
      answerList: [],
      securitySeconds: elapsed,
      quizSeconds: null,
      status: "failed_security",
      failReason: reason,
    });

    handleBan(reason);
  };

  const startSecurity = (): void => {
    const blacklisted = JSON.parse(
      localStorage.getItem("umut_diag_blacklist") || "[]"
    ) as string[];

    if (blacklisted.includes(form.email)) {
      setError("Banlı");
      return;
    }

    setTimer(15);
    setSecurityStartTime(Date.now());
    setStep("security");
  };

  const checkSecurity = (): void => {
    const elapsed = getElapsedSeconds(securityStartTime);

    if (form.bday === "15") {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }

      setSecurityElapsed(elapsed);
      setIsSuccess(true);
      setQuizStartTime(Date.now());
      setTimeout(() => setStep("quiz"), 2000);
    } else {
      void handleSecurityFail("Yanlış cevap.");
    }
  };

  const finalizeTest = async (
    finalRawScore: number,
    finalAnswers: AnswerRecord[]
  ): Promise<void> => {
    const finalPct = Math.round((finalRawScore / QUESTIONS.length) * 100);
    const finalQuizElapsed = getElapsedSeconds(quizStartTime);

    setScore(finalPct);
    setQuizElapsed(finalQuizElapsed);

    await sendToFormspree({
      finalPct,
      answerList: finalAnswers,
      securitySeconds: securityElapsed,
      quizSeconds: finalQuizElapsed,
      status: "completed",
    });

    localStorage.setItem("umut_diag_v16_done", "true");
    setStep("result");
  };

  const handleAnswer = (opt: string): void => {
    if (selectedOpt) return;

    setSelectedOpt(opt);

    const currentQuestion = QUESTIONS[currentIdx];
    const isCorrect = opt === currentQuestion.correct;

    const newAnswer: AnswerRecord = {
      questionId: currentQuestion.id,
      question: currentQuestion.text,
      selected: opt,
      correct: currentQuestion.correct,
      isCorrect,
    };

    const updatedAnswers = [...answers, newAnswer];
    setAnswers(updatedAnswers);

    setTimeout(() => {
      let nextScore = score;

      if (isCorrect) {
        nextScore += 1;
      }

      if (currentIdx < QUESTIONS.length - 1) {
        setScore(nextScore);
        setCurrentIdx(currentIdx + 1);
        setSelectedOpt(null);
      } else {
        void finalizeTest(nextScore, updatedAnswers);
      }
    }, 400);
  };

  const getLabel = (p: number): string => {
    if (p <= 20) return "Rezaletsin";
    if (p <= 40) return "Çok Kötüsün";
    if (p <= 60) return "Fena Değilsin";
    if (p <= 85) return "Yapacağını Biliyordum";
    return "Seni Seviyorum";
  };

  if (error) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "#000",
          color: "#fff",
          textAlign: "center",
          fontFamily: "sans-serif",
          padding: "20px",
        }}
      >
        <div style={{ fontSize: "100px", marginBottom: "30px" }}>❌</div>
        <h1
          style={{
            fontSize: "36px",
            fontWeight: "900",
            letterSpacing: "5px",
            margin: "0",
          }}
        >
          DEFOLUN!
        </h1>
        <p
          style={{
            color: "#ff4d4d",
            fontSize: "18px",
            marginTop: "15px",
            fontWeight: "300",
          }}
        >
          Erişiminiz kalıcı olarak engellendi.
        </p>
      </div>
    );
  }

  if (isCompleted) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#fcf8e3",
          textAlign: "center",
          padding: "20px",
          fontFamily: "sans-serif",
        }}
      >
        <p style={{ color: "#666", fontSize: "18px", lineHeight: "1.6" }}>
          Bu test tek kullanımlıktır. <br />
          Yanıtların zaten Enis'e ulaştı. ❤️
        </p>
      </div>
    );
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#fcf8e3",
        color: "#111",
        fontFamily: "sans-serif",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        padding: "20px",
      }}
    >
      <main
        style={{
          width: "100%",
          maxWidth: "400px",
          background: "#fff",
          padding: "40px 30px",
          borderRadius: "24px",
          boxShadow: "0 15px 35px rgba(0,0,0,0.08)",
        }}
      >
        <header style={{ marginBottom: "30px", textAlign: "center" }}>
          <h1
            style={{
              fontSize: "10px",
              fontWeight: "800",
              color: "#ccc",
              letterSpacing: "2px",
              borderBottom: "1px solid #f0f0f0",
              paddingBottom: "12px",
            }}
          >
            U & E // DIAGNOSTIC V16
          </h1>

          {step === "quiz" && (
            <div
              style={{
                width: "100%",
                height: "6px",
                background: "#f5f5f5",
                borderRadius: "10px",
                marginTop: "20px",
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  width: `${((currentIdx + 1) / QUESTIONS.length) * 100}%`,
                  height: "100%",
                  background: "#FFD700",
                  transition: "width 0.4s ease-out",
                }}
              />
            </div>
          )}
        </header>

        {step === "start" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
            <h2
              style={{
                fontSize: "28px",
                fontWeight: "300",
                textAlign: "center",
                marginBottom: "10px",
              }}
            >
              Beni ne kadar <br />
              <strong style={{ color: "#FFD700" }}>tanıyorsun?</strong>
            </h2>

            <input
              placeholder="İsim Soyisim"
              style={{
                border: "2px solid #f5f5f5",
                padding: "16px",
                borderRadius: "12px",
                outline: "none",
                fontSize: "15px",
              }}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />

            <input
              placeholder="Neyi oluyorsun?"
              style={{
                border: "2px solid #f5f5f5",
                padding: "16px",
                borderRadius: "12px",
                outline: "none",
                fontSize: "15px",
              }}
              onChange={(e) => setForm({ ...form, relation: e.target.value })}
            />

            <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
              <input
                type="email"
                placeholder="E-posta Adresin"
                style={{
                  border:
                    form.email && !isValidEmail(form.email)
                      ? "2px solid #ff4d4d"
                      : "2px solid #f5f5f5",
                  padding: "16px",
                  borderRadius: "12px",
                  outline: "none",
                  fontSize: "15px",
                }}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
              {form.email && !isValidEmail(form.email) && (
                <span
                  style={{ color: "#ff4d4d", fontSize: "11px", marginLeft: "4px" }}
                >
                  Geçerli bir mail adresi girin.
                </span>
              )}
            </div>

            <button
              disabled={form.name.length < 2 || !isValidEmail(form.email)}
              onClick={startSecurity}
              style={{
                background: "#FFD700",
                color: "#fff",
                padding: "18px",
                fontWeight: "800",
                borderRadius: "12px",
                border: "none",
                cursor: "pointer",
                opacity:
                  form.name.length >= 2 && isValidEmail(form.email) ? 1 : 0.3,
                transition: "0.2s",
                marginTop: "10px",
              }}
            >
              BAŞLA
            </button>
          </div>
        )}

        {step === "security" && (
          <div
            style={{
              textAlign: "center",
              display: "flex",
              flexDirection: "column",
              gap: "30px",
              minHeight: "260px",
              justifyContent: "center",
            }}
          >
            {isSuccess ? (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "15px",
                }}
              >
                <div style={{ fontSize: "80px" }}>✅</div>
                <div>
                  <p
                    style={{
                      color: "#4CAF50",
                      fontWeight: "bold",
                      fontSize: "20px",
                      margin: "0",
                    }}
                  >
                    Tebrikler!
                  </p>
                  <p style={{ color: "#999", fontSize: "14px", marginTop: "5px" }}>
                    Teste yönlendiriliyorsunuz...
                  </p>
                </div>
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "25px" }}>
                <div
                  style={{
                    fontSize: "56px",
                    fontWeight: "900",
                    color: timer <= 5 ? "#ff4d4d" : "#FF9800",
                    transition: "color 0.3s",
                  }}
                >
                  {timer}
                </div>

                <h3
                  style={{
                    fontSize: "18px",
                    fontWeight: "500",
                    color: "#444",
                    margin: "0",
                  }}
                >
                  Enis Mayıs'ın kaçında doğmuştur?
                </h3>

                <input
                  type="number"
                  placeholder="Gün"
                  style={{
                    border: "2px solid #FFD700",
                    padding: "18px",
                    borderRadius: "12px",
                    textAlign: "center",
                    fontSize: "26px",
                    outline: "none",
                    width: "120px",
                    margin: "0 auto",
                  }}
                  onChange={(e) => setForm({ ...form, bday: e.target.value })}
                />

                <button
                  onClick={checkSecurity}
                  style={{
                    background: "#333",
                    color: "#fff",
                    padding: "18px",
                    borderRadius: "12px",
                    border: "none",
                    fontWeight: "700",
                    cursor: "pointer",
                    transition: "0.2s",
                  }}
                >
                  ONAYLA
                </button>
              </div>
            )}
          </div>
        )}

        {step === "quiz" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "25px" }}>
            <div
              style={{
                textAlign: "center",
                color: "#ddd",
                fontSize: "13px",
                fontWeight: "600",
              }}
            >
              SORU {currentIdx + 1} / {QUESTIONS.length}
            </div>

            <h3
              style={{
                fontSize: "19px",
                textAlign: "center",
                minHeight: "60px",
                color: "#333",
                fontWeight: "500",
                lineHeight: "1.4",
              }}
            >
              {QUESTIONS[currentIdx].text}
            </h3>

            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {QUESTIONS[currentIdx].options.map((opt) => (
                <button
                  key={opt}
                  onClick={() => handleAnswer(opt)}
                  style={{
                    textAlign: "left",
                    padding: "18px",
                    border: "1px solid #f0f0f0",
                    borderRadius: "12px",
                    background: selectedOpt === opt ? "#FFD700" : "#fff",
                    color: selectedOpt === opt ? "#fff" : "#444",
                    cursor: "pointer",
                    fontSize: "15px",
                    fontWeight: selectedOpt === opt ? "700" : "400",
                    transition: "0.2s",
                  }}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>
        )}

        {step === "result" && (
          <div
            style={{
              textAlign: "center",
              display: "flex",
              flexDirection: "column",
              gap: "25px",
            }}
          >
            <div
              style={{
                fontSize: "72px",
                fontWeight: "900",
                color: "#FFD700",
                letterSpacing: "-3px",
              }}
            >
              %{score}
            </div>

            <h2
              style={{
                fontSize: "26px",
                fontWeight: "300",
                color: "#333",
                margin: "0",
              }}
            >
              {getLabel(score)}
            </h2>

            <div
              style={{
                padding: "20px",
                background: "#fafafa",
                borderLeft: "5px solid #FFD700",
                borderRadius: "8px",
                marginTop: "10px",
              }}
            >
              <p style={{ fontSize: "14px", color: "#777", margin: "0" }}>
                Enis'e detaylı analiz iletildi. ❤️
              </p>
              {quizElapsed !== null && (
                <p style={{ fontSize: "12px", color: "#999", marginTop: "8px" }}>
                  Test süresi: {quizElapsed} sn
                </p>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

