// pawcket-frontend/app/medicalDocViewer.jsx
import React, { useState, useEffect } from "react";
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    ActivityIndicator,
    RefreshControl,
    Alert,
    StatusBar,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import apiService from '../services/api';
import { useAuth } from "../contexts/AuthContext";

export default function MedicalDocViewer() {
    const { token } = useAuth();
    const { docId } = useLocalSearchParams();

    const [document, setDocument] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [isTextExpanded, setIsTextExpanded] = useState(false);

    useEffect(() => {
        if (docId && token) {
            fetchDocument();
        }
    }, [docId, token]);

    // Fetch document details from API
    const fetchDocument = async () => {
        try {
            setIsLoading(true);
            const data = await apiService.getMedicalDocumentById(docId, token);
            setDocument(data);
        } catch (error) {
            console.error('Error fetching document:', error);
            Alert.alert('Error', error.message || 'Failed to load document');
        } finally {
            setIsLoading(false);
            setRefreshing(false);
        }
    };

    const onRefresh = () => {
        setRefreshing(true);
        fetchDocument();
    };

    // Back to Health Record Upload screen
    const handleBack = () => {
        router.back();
    };

    const getKindIcon = (kind) => {
        const icons = {
            prescription: "medical",
            medical_history: "document-text",
            vaccines: "fitness",
            health_record: "heart",
            other: "document",
        };
        return icons[kind] || "document";
    };

    const getKindColor = (kind) => {
        const colors = {
            prescription: "#FF6B6B",
            medical_history: "#4ECDC4",
            vaccines: "#95E1D3",
            health_record: "#F38181",
            other: "#A8B2C8",
        };
        return colors[kind] || "#A8B2C8";
    };

    const formatDate = (dateString) => {
        if (!dateString) return "N/A";
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    };

    const formatFieldLabel = (key) => {
        return key
            .replace(/([A-Z])/g, ' $1')
            .replace(/_/g, ' ')
            .replace(/^./, str => str.toUpperCase())
            .trim();
    };

    // Render different types of data fields
    const renderDataField = (label, value, isImportant = false) => {
        if (!value) return null;

        // Handle arrays
        if (Array.isArray(value)) {
            if (value.length === 0) return null;
            return (
                <View key={label} style={styles.dataField}>
                    <Text style={[styles.fieldLabel, isImportant && styles.importantLabel]}>
                        {label}
                    </Text>
                    {value.map((item, index) => (
                        <View key={index} style={styles.arrayItem}>
                            <Text style={styles.bulletPoint}>•</Text>
                            <View style={styles.arrayItemContent}>
                                {typeof item === 'object' && item !== null ? (
                                    Object.entries(item).map(([key, val]) => {
                                        if (!val) return null;
                                        return (
                                            <Text key={key} style={styles.fieldValue}>
                                                <Text style={styles.nestedLabel}>{formatFieldLabel(key)}: </Text>
                                                {String(val)}
                                            </Text>
                                        );
                                    })
                                ) : (
                                    <Text style={styles.fieldValue}>{String(item)}</Text>
                                )}
                            </View>
                        </View>
                    ))}
                </View>
            );
        }

        // Handle nested objects
        if (typeof value === 'object' && value !== null) {
            const hasContent = Object.values(value).some(v => v !== null && v !== undefined && v !== '');
            if (!hasContent) return null;

            return (
                <View key={label} style={styles.dataField}>
                    <Text style={[styles.fieldLabel, isImportant && styles.importantLabel]}>
                        {label}
                    </Text>
                    <View style={styles.nestedObject}>
                        {Object.entries(value).map(([key, val]) => {
                            if (!val) return null;
                            return (
                                <View key={key} style={styles.nestedField}>
                                    <Text style={styles.nestedLabel}>{formatFieldLabel(key)}:</Text>
                                    <Text style={styles.nestedValue}>{String(val)}</Text>
                                </View>
                            );
                        })}
                    </View>
                </View>
            );
        }

        // Handle simple values
        return (
            <View key={label} style={styles.dataField}>
                <Text style={[styles.fieldLabel, isImportant && styles.importantLabel]}>
                    {label}
                </Text>
                <Text style={[styles.fieldValue, isImportant && styles.importantValue]}>
                    {String(value)}
                </Text>
            </View>
        );
    };

    // Render the extracted structured data
    const renderExtractedData = (data) => {
        if (!data || typeof data !== 'object') {
            return (
                <View style={styles.emptyState}>
                    <Ionicons name="alert-circle-outline" size={50} color="#A8B2C8" />
                    <Text style={styles.emptyStateText}>No extracted data available</Text>
                </View>
            );
        }

        // Important fields to highlight
        const importantFields = [
            'date',
            'pet_name',
            'chief_complaint',
            'diagnosis',
            'assessment',
            'plan',
            'doc_type'
        ];

        const entries = Object.entries(data);

        return (
            <View style={styles.dataContainer}>
                {entries.map(([key, value]) => {
                    // Skip empty values
                    if (!value) return null;
                    if (Array.isArray(value) && value.length === 0) return null;
                    if (typeof value === 'object' && value !== null && Object.keys(value).length === 0) return null;

                    const isImportant = importantFields.includes(key);
                    const label = formatFieldLabel(key);

                    return renderDataField(label, value, isImportant);
                })}
            </View>
        );
    };

    if (isLoading) {
        return (
            <View style={[styles.container, styles.centerContent]}>
                <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
                <ActivityIndicator size="large" color="#F4C430" />
                <Text style={styles.loadingText}>Loading document...</Text>
            </View>
        );
    }

    if (!document) {
        return (
            <View style={[styles.container, styles.centerContent]}>
                <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
                <Ionicons name="document-outline" size={80} color="#A8B2C8" />
                <Text style={styles.emptyStateText}>Document not found</Text>
                <TouchableOpacity style={styles.backButtonLarge} onPress={handleBack}>
                    <Text style={styles.backButtonText}>Go Back</Text>
                </TouchableOpacity>
            </View>
        );
    }

    const kindColor = getKindColor(document.kind);
    const kindIcon = getKindIcon(document.kind);

    return (
        <View style={styles.container}>
            <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

            <ScrollView
                contentContainerStyle={styles.scrollContainer}
                showsVerticalScrollIndicator={false}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={onRefresh}
                        colors={["#F4C430"]}
                        tintColor="#F4C430"
                    />
                }
            >
                {/* Header */}
                <View style={styles.header}>
                    <TouchableOpacity style={styles.headerBackButton} onPress={handleBack}>
                        <Ionicons name="chevron-back" size={24} color="#F4C430" />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>Medical Document</Text>
                </View>

                {/* Document Type Badge */}
                <View style={[styles.kindBadge, { backgroundColor: kindColor }]}>
                    <Ionicons name={kindIcon} size={24} color="#FFFFFF" />
                    <Text style={styles.kindText}>
                        {document.kind.replace(/_/g, ' ').toUpperCase()}
                    </Text>
                </View>

                {/* Document Metadata */}
                <View style={styles.metadataCard}>
                    <View style={styles.metadataRow}>
                        <Ionicons name="calendar-outline" size={20} color="#F4C430" />
                        <View style={styles.metadataTextContainer}>
                            <Text style={styles.metadataLabel}>Created</Text>
                            <Text style={styles.metadataValue}>
                                {formatDate(document.createdAt)}
                            </Text>
                        </View>
                    </View>

                    {document.filename && (
                        <View style={styles.metadataRow}>
                            <Ionicons name="document-outline" size={20} color="#F4C430" />
                            <View style={styles.metadataTextContainer}>
                                <Text style={styles.metadataLabel}>Filename</Text>
                                <Text style={styles.metadataValue} numberOfLines={2}>
                                    {document.filename}
                                </Text>
                            </View>
                        </View>
                    )}

                    {document.size && (
                        <View style={styles.metadataRow}>
                            <Ionicons name="cloud-outline" size={20} color="#F4C430" />
                            <View style={styles.metadataTextContainer}>
                                <Text style={styles.metadataLabel}>File Size</Text>
                                <Text style={styles.metadataValue}>
                                    {(document.size / 1024).toFixed(2)} KB
                                </Text>
                            </View>
                        </View>
                    )}
                </View>



                {/* Extracted Structured Data */}
                <View style={styles.section}>
                    <View style={styles.sectionHeader}>
                        <Ionicons name="list-outline" size={18} color="#333" />
                        <Text style={styles.sectionTitle}>Analysis Result</Text>
                    </View>
                    <View style={styles.dataCard}>
                        {renderExtractedData(document.data)}
                    </View>
                </View>

                {/* Collapsible Original Text Section - Moved to Bottom */}
                {document.extractedText && (
                    <View style={styles.section}>
                        <TouchableOpacity
                            style={styles.collapsibleHeader}
                            onPress={() => setIsTextExpanded(!isTextExpanded)}
                            activeOpacity={0.7}
                        >
                            <View style={styles.collapsibleHeaderContent}>
                                <Ionicons name="document-text-outline" size={18} color="#666" />
                                <Text style={styles.collapsibleTitle}>Original Extracted Text</Text>
                            </View>
                            <Ionicons
                                name={isTextExpanded ? "chevron-up" : "chevron-down"}
                                size={20}
                                color="#666"
                            />
                        </TouchableOpacity>

                        {isTextExpanded && (
                            <View style={styles.textPreviewCard}>
                                <Text style={styles.extractedText}>
                                    {document.extractedText}
                                </Text>
                            </View>
                        )}
                    </View>
                )}
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#F5F5F5",
    },
    centerContent: {
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    scrollContainer: {
        paddingHorizontal: 20,
        paddingTop: 60,
        paddingBottom: 40,
    },
    header: {
        flexDirection: "row",
        alignItems: "center",
        marginBottom: 20,
    },
    headerBackButton: {
        marginRight: 15,
        padding: 5,
    },
    headerTitle: {
        fontSize: 24,
        fontWeight: "bold",
        color: "#F4C430",
        flex: 1,
    },
    loadingText: {
        marginTop: 10,
        fontSize: 16,
        color: "#666",
    },
    kindBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-start',
        paddingHorizontal: 20,
        paddingVertical: 12,
        borderRadius: 25,
        marginBottom: 20,
    },
    kindText: {
        color: "#FFFFFF",
        fontSize: 14,
        fontWeight: "bold",
        marginLeft: 8,
    },
    metadataCard: {
        backgroundColor: "#FFFFFF",
        borderRadius: 15,
        padding: 20,
        marginBottom: 20,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
    metadataRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        marginBottom: 15,
    },
    metadataTextContainer: {
        marginLeft: 12,
        flex: 1,
    },
    metadataLabel: {
        fontSize: 12,
        color: "#A8B2C8",
        marginBottom: 4,
    },
    metadataValue: {
        fontSize: 14,
        color: "#333",
        fontWeight: "500",
    },
    section: {
        marginBottom: 20,
    },
    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: "bold",
        color: "#333",
        marginLeft: 8,
    },
    textPreviewCard: {
        backgroundColor: "#FFFFFF",
        borderRadius: 15,
        padding: 20,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
    extractedText: {
        fontSize: 14,
        color: "#666",
        lineHeight: 22,
    },
    dataCard: {
        backgroundColor: "#FFFFFF",
        borderRadius: 15,
        padding: 20,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
    dataContainer: {
        gap: 16,
    },
    dataField: {
        borderBottomWidth: 1,
        borderBottomColor: "#F0F0F0",
        paddingBottom: 12,
        marginBottom: 12,
    },
    fieldLabel: {
        fontSize: 13,
        color: "#A8B2C8",
        marginBottom: 8,
        textTransform: 'capitalize',
        fontWeight: "600",
    },
    fieldValue: {
        fontSize: 15,
        color: "#333",
        lineHeight: 22,
    },
    importantLabel: {
        color: "#F4C430",
        fontWeight: "700",
        fontSize: 14,
    },
    importantValue: {
        fontSize: 16,
        fontWeight: "600",
        color: "#000",
    },
    arrayItem: {
        flexDirection: 'row',
        marginBottom: 8,
        paddingLeft: 4,
    },
    bulletPoint: {
        fontSize: 16,
        color: "#F4C430",
        marginRight: 8,
        fontWeight: "bold",
        marginTop: 2,
    },
    arrayItemContent: {
        flex: 1,
    },
    nestedObject: {
        backgroundColor: "#F9F9F9",
        padding: 12,
        borderRadius: 8,
        marginTop: 4,
    },
    nestedField: {
        marginBottom: 8,
    },
    nestedLabel: {
        fontSize: 13,
        color: "#666",
        fontWeight: "600",
        marginBottom: 2,
    },
    nestedValue: {
        fontSize: 14,
        color: "#333",
        lineHeight: 20,
    },
    emptyState: {
        alignItems: 'center',
        paddingVertical: 40,
    },
    emptyStateText: {
        marginTop: 15,
        fontSize: 16,
        color: "#A8B2C8",
        textAlign: 'center',
    },
    backButtonLarge: {
        marginTop: 20,
        backgroundColor: "#F4C430",
        paddingHorizontal: 30,
        paddingVertical: 12,
        borderRadius: 25,
    },
    backButtonText: {
        color: "#FFFFFF",
        fontSize: 16,
        fontWeight: "600",
    },
    collapsibleHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: "#FFFFFF",
        padding: 16,
        borderRadius: 12,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
        elevation: 2,
        marginBottom: 8,
    },
    collapsibleHeaderContent: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    collapsibleTitle: {
        fontSize: 16,
        fontWeight: "600",
        color: "#666",
        marginLeft: 8,
    },
});