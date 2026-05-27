import { View, Text, StyleSheet, TextInput, Button, ScrollView } from 'react-native';
import { useState } from 'react';
import * as DocumentPicker from 'expo-document-picker';
import axios from 'axios';

export default function HomeScreen() {
    const [message, setMessage] = useState<string>("");
    const [textOfPDF, setTextOfPDF] = useState<string>("");
    const [mensajes, setMensajes] = useState<{ role: string; content: string }[]>([]);

    const handleSendMessage = (text: string) => {
        setMessage(text);
    }

    // Seleccionar el archivo PDF y enviarlo al backend para extraer el texto
    async function handleFile() {
        const fileSelected = await DocumentPicker.getDocumentAsync({
            type: "application/pdf",
        });

        if (!fileSelected.canceled) {
            const file = fileSelected.assets[0];
            const path = file.uri;
            const formData = new FormData();
            formData.append("file", {
                uri: path,
                name: file.name,
                type: 'application/pdf',
            });

            try {
                const resultRequest = await axios.post("http://192.168.1.75:8081/files", formData, {
                    headers: {
                        "Content-Type": "multipart/form-data",
                    },
                });
                console.log("Texto extraído del PDF:", resultRequest.data);
                setTextOfPDF(resultRequest.data); // Guardar el texto extraído del PDF
            } catch (error) {
                console.error("Error al cargar el archivo:", error);
            }
        }
    }
    // Enviar mensaje y procesar la respuesta del modelo Mistral
    async function handleSend() {
        if (textOfPDF && message) {
            const messages = [
                {
                    role: "system",
                    content: textOfPDF // Usar el texto extraído del PDF
                },
                {
                    role: "user",
                    content: "Necesito que lo que preguntes lo bases en el texto que previamente tienes"
                },
                {
                    role: "user",
                    content: message
                }
            ];

            const data = {
                messages: messages,
            };

            try {
                const result = await axios.post("http://192.168.1.75:8081/files/completion", data);
                const newMessages = result.data.messages.slice(2); // Ignorar los dos primeros mensajes (system y user)
                setMensajes(newMessages); // Actualizar el estado con los nuevos mensajes
                console.log("Respuesta generada:", newMessages);
            } catch (error) {
                console.error("Error al enviar el mensaje:", error);
            }
        } else if (!textOfPDF) {
            alert("No se ha seleccionado un archivo PDF");
        } else {
            alert("No se ha ingresado un mensaje");
        }
    }

    return (
        <View style={styles.container}>
            <ScrollView style={styles.chatlist}>
                {mensajes.map((item, index) => (
                    <View style={styles.burbujas} key={index}>
                        <Text>{item.content}</Text>
                    </View>
                ))}

                <View style={[styles.burbujas, styles.derecha]}>
                    <Text>Mensaje</Text>
                </View>
            </ScrollView>

            <View style={styles.input}>
                <Button title="+" onPress={handleFile} />

                <TextInput
                    placeholder="Escribe un mensaje"
                    style={{
                        fontSize: 18,
                        flex: 1,
                    }}
                    value={message}
                    onChangeText={handleSendMessage}
                />
                <Button title="Enviar" onPress={handleSend} />
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        width: '100%',
    },
    burbujas: {
        width: 'auto',
        maxWidth: '80%',
        height: 'auto',
        backgroundColor: 'white',
        padding: 5,
        borderRadius: 10,
        marginTop: 10,
    },
    derecha: {
        alignSelf: 'flex-end',
    },
    input: {
        width: '100%',
        height: 60,
        padding: 10,
        flexDirection: 'row',
        alignItems: 'center',
    },
    chatlist: {
        width: '100%',
        height: '100%',
        padding: 10,
        flex: 1,
    },
});
