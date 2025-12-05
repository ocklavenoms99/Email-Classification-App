import React, { createContext, useContext, useState, useEffect } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  GoogleSignin,
  statusCodes,
} from "@react-native-google-signin/google-signin";
import { sendNotification } from "../utils/notify";
import { createOrUpdateUser, uploadEmails, getEmailsFromDB, getUsers, createNotification } from "../api/authApi";
import { Buffer } from "buffer";

const AuthContext = createContext({});

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within an AuthProvider");
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [emails, setEmails] = useState([]);
  const [emailsLoading, setEmailsLoading] = useState(false);

  useEffect(() => {
    GoogleSignin.configure({
      webClientId:
        "724544742824-7v8m02k80at11pmif896o76n7m9ous8p.apps.googleusercontent.com",
      offlineAccess: true,
      hostedDomain: "",
      forceCodeForRefreshToken: true,
      scopes: [
        "https://www.googleapis.com/auth/userinfo.profile",
        "https://www.googleapis.com/auth/userinfo.email",
        "https://www.googleapis.com/auth/gmail.readonly",
      ],
    });
    restoreSession();
  }, []);

  const restoreSession = async () => {
    try {
      setLoading(true);
      const savedUser = await AsyncStorage.getItem("@user");
      const savedEmails = await AsyncStorage.getItem("@emails");
      
      if (savedUser) {
        const userData = JSON.parse(savedUser);
        setUser(userData);
        
        try {
          const backendUsers = await getUsers();
          const backendUser = backendUsers.find(u => u.email === userData.email);
          
          if (backendUser) {
            const backendEmails = await getEmailsFromDB(backendUser._id);
            if (backendEmails && backendEmails.length > 0) {
              setEmails(backendEmails);
              await AsyncStorage.setItem("@emails", JSON.stringify(backendEmails));
            } else if (savedEmails) {
              setEmails(JSON.parse(savedEmails));
            }
          } else if (savedEmails) {
            setEmails(JSON.parse(savedEmails));
          }
        } catch (backendError) {
             // console.warn("Backend email restore failed, using local cache:", backendError);
          if (savedEmails) setEmails(JSON.parse(savedEmails));
        }
      } else if (savedEmails) {
        setEmails(JSON.parse(savedEmails));
      }
    } catch (err) {
    } finally {
      setLoading(false);
    }
  };

  const signIn = async () => {
    try {
      setLoading(true);
      setError(null);
      await GoogleSignin.hasPlayServices({
        showPlayServicesUpdateDialog: true,
      });
      const userInfo = await GoogleSignin.signIn();
      if (userInfo && userInfo.data && userInfo.data.user) {
        const loggedUser = userInfo.data.user;
        
        try {
          const backendUser = await createOrUpdateUser({
            googleId: loggedUser.id,
            name: loggedUser.name,
            email: loggedUser.email,
            photo: loggedUser.photo,
          });
        } catch (backendError) {
             // console.warn("Backend sync failed, continuing with local storage:", backendError);
        }
        
        setUser(loggedUser);
        await AsyncStorage.setItem("@user", JSON.stringify(loggedUser));
        
        await sendNotification(
          "Signed In",
          `Welcome back ${loggedUser.name || ""}`
        );
        
        fetchEmails(true);
      } else {
        setError("No user data received");
      }
    } catch (error) {
      if (error.code === statusCodes.SIGN_IN_CANCELLED) {
        setError("Sign-in was cancelled");
      } else if (error.code === statusCodes.IN_PROGRESS) {
        setError("Sign-in is already in progress");
      } else if (error.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
        setError("Play services not available");
      } else {
        setError(error.message || "Something went wrong with sign-in");
      }
    } finally {
      setLoading(false);
    }
  };

  const signOut = async () => {
    try {
      setLoading(true);
      await GoogleSignin.signOut();
      await AsyncStorage.multiRemove(["@user", "@emails"]);
      setUser(null);
      setEmails([]);
      setError(null);
      await sendNotification("Signed Out", "You have been signed out.");
    } catch (error) {
      setError("Error signing out");
    } finally {
      setLoading(false);
    }
  };

  const revokeAccess = async () => {
    try {
      setLoading(true);
      await GoogleSignin.revokeAccess();
      await AsyncStorage.multiRemove(["@user", "@emails"]);
      setUser(null);
      setEmails([]);
      setError(null);
      await sendNotification(
        "Access Revoked",
        "Your Google access has been revoked."
      );
    } catch (error) {
      setError("Error revoking access");
    } finally {
      setLoading(false);
    }
  };

  const fetchEmails = async (forceRefresh = false) => {
    try {
      setEmailsLoading(true);
      setError(null);

      const cachedEmails = await AsyncStorage.getItem("@emails");
      if (cachedEmails && !forceRefresh) {
        setEmails(JSON.parse(cachedEmails));
      }

      const tokens = await GoogleSignin.getTokens();
      const response = await fetch(
        "https://gmail.googleapis.com/gmail/v1/users/me/messages?maxResults=10",
        {
          headers: {
            Authorization: `Bearer ${tokens.accessToken}`,
            "Content-Type": "application/json",
          },
        }
      );

      if (!response.ok) {
        throw new Error(
          `Gmail API error: ${response.status} ${response.statusText}`
        );
      }

      const data = await response.json();
      if (data.messages && data.messages.length > 0) {
        const decodeBase64Url = (input) => {
          if (!input) return "";
          const base64 = input.replace(/-/g, "+").replace(/_/g, "/");
          try {
            return Buffer.from(base64, "base64").toString("utf8");
          } catch (e) {
            return "";
          }
        };

        const extractBodyText = (payload) => {
          if (!payload) return "";
          if (payload.body && payload.body.data) {
            return decodeBase64Url(payload.body.data);
          }
          if (Array.isArray(payload.parts)) {
            const plainPart = payload.parts.find(
              (p) => p.mimeType === "text/plain" && p.body && p.body.data
            );
            if (plainPart) return decodeBase64Url(plainPart.body.data);

            const htmlPart = payload.parts.find(
              (p) => p.mimeType === "text/html" && p.body && p.body.data
            );
            if (htmlPart) {
              const html = decodeBase64Url(htmlPart.body.data);
              return html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
            }

            for (const part of payload.parts) {
              const nested = extractBodyText(part);
              if (nested) return nested;
            }
          }
          return "";
        };

        const emailPromises = data.messages.map(async (message) => {
          const detailResponse = await fetch(
            `https://gmail.googleapis.com/gmail/v1/users/me/messages/${message.id}`,
            {
              headers: {
                Authorization: `Bearer ${tokens.accessToken}`,
                "Content-Type": "application/json",
              },
            }
          );

          if (detailResponse.ok) {
            const detailData = await detailResponse.json();
            const subject =
              detailData.payload?.headers?.find((h) => h.name === "Subject")
                ?.value || "No Subject";
            const from =
              detailData.payload?.headers?.find((h) => h.name === "From")
                ?.value || "Unknown Sender";
            const date =
              detailData.payload?.headers?.find((h) => h.name === "Date")
                ?.value || "Unknown Date";
            const bodyText = extractBodyText(detailData.payload);

            return {
              id: message.id,
              subject,
              from,
              date,
              snippet: bodyText || detailData.snippet || "No content",
              body: bodyText,
            };
          }
          return null;
        });

        const emailDetails = await Promise.all(emailPromises);
        const validEmails = emailDetails.filter((email) => email !== null);

        setEmails(validEmails);
        await AsyncStorage.setItem("@emails", JSON.stringify(validEmails));
        
        if (user && user.email && validEmails.length > 0) {
          try {
            let backendUserId = null;
            try {
              const backendUsers = await getUsers();
              const backendUser = backendUsers.find(u => u.email === user.email);
              backendUserId = backendUser?._id || null;
            } catch {}

            const uploadResult = await uploadEmails(validEmails, user.email, backendUserId);

            if (uploadResult && Array.isArray(uploadResult.createdEmails)) {
              for (const created of uploadResult.createdEmails) {
                const tag = created.classification === "FRAUD" ? "Fraud" : "Safe";
                const notificationTitle = "New Email";
                const notificationMessage = `${tag}: ${created.from} - ${created.subject}`;
                
                await sendNotification(notificationTitle, notificationMessage);
                
                try {
                  await createNotification({
                    userId: backendUserId,
                    title: notificationTitle,
                    message: notificationMessage,
                    type: "EMAIL",
                    metadata: {
                      emailId: created._id,
                      classification: created.classification,
                      probability: created.predictionProbability,
                    },
                  });
                } catch (dbError) {
                     // console.warn("Failed to store notification in DB:", dbError);
                }
              }
            }

            if (backendUserId) {
              try {
                const dbEmails = await getEmailsFromDB(backendUserId);
                if (Array.isArray(dbEmails)) {
                  setEmails(dbEmails);
                  await AsyncStorage.setItem("@emails", JSON.stringify(dbEmails));
                }
              } catch (e) {
                   // console.warn("Failed to load emails from DB after upload:", e);
              }
            }
          } catch (backendError) {
               // console.warn("Email backend sync failed:", backendError);
          }
        }
      } else {
        setEmails([]);
        await AsyncStorage.setItem("@emails", JSON.stringify([]));
      }
    } catch (error) {
      setError(`Failed to fetch emails: ${error.message}`);
    } finally {
      setEmailsLoading(false);
    }
  };

  const isSignedIn = () => !!user;

  const value = {
    user,
    loading,
    error,
    emails,
    emailsLoading,
    signIn,
    signOut,
    revokeAccess,
    fetchEmails,
    isSignedIn,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
