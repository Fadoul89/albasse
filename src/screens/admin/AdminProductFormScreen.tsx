import React, { useEffect, useRef, useState } from 'react';
import { View, Text, TextInput, StyleSheet, ScrollView, Pressable, Switch, ActivityIndicator } from 'react-native';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import type { RouteProp } from '@react-navigation/native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../navigation/types';
import { colors, fonts, radius, spacing } from '../../theme';
import { useProduct, useProducts } from '../../hooks/useProducts';
import { useCategories } from '../../hooks/useCategories';
import { useReviews } from '../../hooks/useReviews';
import { useToastStore } from '../../store/toastStore';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import { uploadProductImage } from '../../lib/imageUpload';
import { addFictionalReview, deleteReview } from '../../lib/reviews';
import { slugify } from '../../lib/slugify';
import { mainCategories, rootOf } from '../../lib/subCategories';
import { sizeGroupsFor } from '../../lib/sizeCatalog';
import { STANDARD_COLORS } from '../../lib/colorCatalog';
import { colorSwatchHex } from '../../lib/colorSwatch';
import { fetchPartnerData, setProductPartner, type PartnerData } from '../../lib/partnersData';
import { CategoryPicker } from '../../components/CategoryPicker';
import { PartnerPicker } from '../../components/PartnerPicker';
import { ScreenHeader } from '../../components/ScreenHeader';
import { GoldButton } from '../../components/GoldButton';
import { StarRating } from '../../components/StarRating';

interface Props {
  route: RouteProp<RootStackParamList, 'AdminProductForm'>;
}

export function AdminProductFormScreen({ route }: Props) {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const productId = route.params?.productId;
  const { product: existing } = useProduct(productId ?? '');
  const { products: allProducts } = useProducts({ raw: true });
  const { categories } = useCategories();
  const isEditing = Boolean(productId && existing);

  const [name, setName] = useState(existing?.name ?? '');
  const [description, setDescription] = useState(existing?.description ?? '');
  const [price, setPrice] = useState(existing ? String(existing.price) : '');
  const [comparePrice, setComparePrice] = useState(existing?.compare_at_price ? String(existing.compare_at_price) : '');
  const [stock, setStock] = useState(existing ? String(existing.stock) : '');
  const [images, setImages] = useState<string[]>(existing?.images ?? []);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [colors_, setColors] = useState(existing?.colors.join(', ') ?? '');
  const [sizes, setSizes] = useState(existing?.sizes.join(', ') ?? '');
  const [categoryId, setCategoryId] = useState(existing?.category_id ?? '');

  // Liste de couleurs standards (toujours proposée, quelle que soit la catégorie) : même principe que les tailles.
  const [manualColors, setManualColors] = useState(() => {
    const current = (existing?.colors ?? []).filter(Boolean);
    return current.length > 0 && !current.every((c) => STANDARD_COLORS.includes(c));
  });

  // Listes de tailles standards (chaussures, vêtements, robe/ebaya) selon la catégorie choisie : évite de taper
  // librement et les erreurs qu'on a vues dans les couleurs ("01", "02"...). « Texte libre » reste possible.
  const selectedCategory = categories.find((c) => c.id === categoryId) ?? null;
  const rootCategory = rootOf(categories, categoryId);
  const sizeGroups = sizeGroupsFor(rootCategory?.name ?? null, selectedCategory?.name ?? null);
  const catalogSizeValues = sizeGroups ? sizeGroups.flatMap((g) => g.values) : [];
  const [manualSizes, setManualSizes] = useState(() => {
    const current = (existing?.sizes ?? []).filter(Boolean);
    if (!sizeGroups) return true;
    return current.length > 0 && !current.every((s) => catalogSizeValues.includes(s));
  });
  const [isFlashSale, setIsFlashSale] = useState(existing?.is_flash_sale ?? false);
  const [notifyOnPublish, setNotifyOnPublish] = useState(existing?.notify_on_publish ?? !productId);
  const [commissionRate, setCommissionRate] = useState(
    existing?.affiliate_commission_rate != null ? String(existing.affiliate_commission_rate) : ''
  );
  const [saving, setSaving] = useState(false);
  const showToast = useToastStore((s) => s.show);

  // Partenaire de l'article (administrateur seulement, docs/partenaires.md) : tant que le script add-partners.sql n'est pas lancé, cette partie n'apparaît pas
  const [partnerData, setPartnerData] = useState<PartnerData | null>(null);
  const [partnerId, setPartnerId] = useState<string | null>(null);
  const [partnerNote, setPartnerNote] = useState('');
  const initialPartner = useRef<{ partnerId: string | null; note: string }>({ partnerId: null, note: '' });
  const partnerLoadedFor = useRef<string | null>(null);
  useEffect(() => {
    let alive = true;
    fetchPartnerData().then((d) => {
      if (alive) setPartnerData(d);
    });
    return () => {
      alive = false;
    };
  }, []);
  useEffect(() => {
    // le partenaire déjà choisi pour cet article (une seule fois : un choix en cours n'est jamais écrasé)
    if (!partnerData || !productId || partnerLoadedFor.current === productId) return;
    partnerLoadedFor.current = productId;
    const link = partnerData.links.find((l) => l.product_id === productId);
    initialPartner.current = { partnerId: link?.partner_id ?? null, note: link?.note ?? '' };
    setPartnerId(link?.partner_id ?? null);
    setPartnerNote(link?.note ?? '');
  }, [partnerData, productId]);

  const { reviews, refresh: refreshReviews } = useReviews(productId ?? '');
  const [reviewAuthor, setReviewAuthor] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [addingReview, setAddingReview] = useState(false);

  const handleAddReview = async () => {
    if (!productId || !reviewAuthor.trim() || !reviewComment.trim()) {
      showToast('Merci de remplir le nom et le commentaire.', { title: 'Champs manquants', type: 'error' });
      return;
    }
    setAddingReview(true);
    const { error } = await addFictionalReview(productId, reviewAuthor.trim(), reviewRating, reviewComment.trim());
    setAddingReview(false);
    if (error) {
      showToast(error, { title: 'Erreur', type: 'error' });
      return;
    }
    setReviewAuthor('');
    setReviewComment('');
    setReviewRating(5);
    refreshReviews();
    showToast('Avis ajouté.', { title: 'Avis ajouté ✓', type: 'success' });
  };

  const handleDeleteReview = async (reviewId: string) => {
    const { error } = await deleteReview(reviewId);
    if (error) {
      showToast(error, { title: 'Erreur', type: 'error' });
      return;
    }
    refreshReviews();
  };

  useEffect(() => {
    // par défaut : la première catégorie principale (jamais une sous-catégorie)
    const first = mainCategories(categories)[0];
    if (!categoryId && first) {
      setCategoryId(first.id);
    }
  }, [categories, categoryId]);

  useEffect(() => {
    if (existing) {
      setName(existing.name);
      setDescription(existing.description);
      setPrice(String(existing.price));
      setComparePrice(existing.compare_at_price ? String(existing.compare_at_price) : '');
      setStock(String(existing.stock));
      setImages(existing.images);
      setColors(existing.colors.join(', '));
      setSizes(existing.sizes.join(', '));
      setCategoryId(existing.category_id);
      setIsFlashSale(existing.is_flash_sale);
      setNotifyOnPublish(existing.notify_on_publish);
      setCommissionRate(existing.affiliate_commission_rate != null ? String(existing.affiliate_commission_rate) : '');
    }
  }, [existing]);

  const handlePickImage = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      showToast("Autorisez l'accès aux photos pour ajouter des images.", { title: 'Permission requise', type: 'error' });
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      quality: 0.8,
    });
    if (result.canceled) return;

    setUploadingImage(true);
    for (const asset of result.assets) {
      const { url, error } = await uploadProductImage(asset.uri);
      if (error) {
        showToast(error, { title: 'Erreur de téléversement', type: 'error' });
        continue;
      }
      if (url) setImages((prev) => [...prev, url]);
    }
    setUploadingImage(false);
  };

  const handleRemoveImage = (uri: string) => {
    setImages((prev) => prev.filter((i) => i !== uri));
  };

  const handleSave = async () => {
    if (!name || !price) {
      showToast('Le nom et le prix sont obligatoires.', { title: 'Champs manquants', type: 'error' });
      return;
    }
    if (!isSupabaseConfigured) {
      showToast('Connectez Supabase (.env) pour enregistrer réellement les produits.', { title: 'Mode démo', type: 'error' });
      return;
    }

    const baseSlug = slugify(name);
    let slug = baseSlug;
    let suffix = 2;
    while (allProducts.some((p) => p.slug === slug && p.id !== productId)) {
      slug = `${baseSlug}-${suffix}`;
      suffix += 1;
    }

    const payload = {
      name,
      slug,
      description,
      price: Number(price),
      compare_at_price: comparePrice ? Number(comparePrice) : null,
      stock: Number(stock) || 0,
      images,
      colors: colors_.split(',').map((s) => s.trim()).filter(Boolean),
      sizes: sizes.split(',').map((s) => s.trim()).filter(Boolean),
      category_id: categoryId,
      is_flash_sale: isFlashSale,
      flash_sale_ends_at: isFlashSale ? new Date(Date.now() + 1000 * 60 * 60 * 24).toISOString() : null,
      notify_on_publish: notifyOnPublish,
      affiliate_commission_rate: commissionRate.trim() ? Number(commissionRate.trim().replace(',', '.')) : null,
    };

    setSaving(true);
    try {
      const result = isEditing
        ? await supabase.from('products').update(payload).eq('id', productId)
        : await supabase.from('products').insert(payload).select('id').single();

      if (result.error) {
        console.error('Erreur enregistrement produit:', result.error);
        showToast(result.error.message, { title: 'Erreur', type: 'error' });
        return;
      }
      const savedId = isEditing ? productId : ((result.data as { id?: string } | null)?.id ?? null);

      // le partenaire de l'article : seulement si on l'a changé (ou choisi pour un nouvel article) ; l'article est déjà enregistré quoi qu'il arrive
      const partnerChanged = partnerData && (partnerId !== initialPartner.current.partnerId || (partnerId && partnerNote.trim() !== initialPartner.current.note.trim()));
      if (partnerData && savedId && partnerChanged) {
        const saved = await setProductPartner(savedId, partnerId, partnerNote);
        if (!saved.ok) {
          showToast(`« ${name} » est enregistré, mais pas son partenaire : ${saved.message} Rouvrez l'article pour réessayer.`, { title: 'Partenaire non enregistré', type: 'error' });
          navigation.goBack();
          return;
        }
      }

      if (isEditing && existing && existing.slug !== slug) {
        await supabase.from('product_slug_history').insert({ slug: existing.slug, product_id: productId });
      }

      showToast(`"${name}" a bien été ${isEditing ? 'modifié' : 'créé'}.`, { title: 'Produit enregistré ✓', type: 'success' });
      navigation.goBack();
    } catch (e) {
      console.error('Exception enregistrement produit:', e);
      showToast(e instanceof Error ? e.message : String(e), { title: 'Erreur inattendue', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.screen}>
      <ScreenHeader title={isEditing ? 'Modifier le produit' : 'Nouveau produit'} showBack />
      <ScrollView contentContainerStyle={styles.content}>
        <Field label="Nom" value={name} onChangeText={setName} />
        <Field label="Description" value={description} onChangeText={setDescription} multiline />
        <Field label="Prix (FCFA)" value={price} onChangeText={setPrice} keyboardType="numeric" />
        <Field label="Prix barré (optionnel)" value={comparePrice} onChangeText={setComparePrice} keyboardType="numeric" />
        <Text style={styles.priceHint} testID="old-price-hint">
          {`Le prix barré ne s’affiche que pendant une Vente flash (24 h) ou une promotion choisie par Zara ; sinon il est mis de côté, sans être effacé.${
            existing?.old_price_saved ? ` Ancien prix mis de côté : ${Number(existing.old_price_saved).toLocaleString('fr-FR')} FCFA.` : ''
          }`}
        </Text>
        <Field label="Stock" value={stock} onChangeText={setStock} keyboardType="numeric" />
        <Text style={styles.label}>Photos</Text>
        <View style={styles.imagesRow}>
          {images.map((uri) => (
            <View key={uri} style={styles.imageThumbWrap}>
              <Image accessibilityLabel="Photo de l'article" source={{ uri }} style={styles.imageThumb} contentFit="cover" />
              <Pressable style={styles.imageRemoveBtn} onPress={() => handleRemoveImage(uri)}>
                <Text style={styles.imageRemoveText}>✕</Text>
              </Pressable>
            </View>
          ))}
          <Pressable style={styles.addImageBtn} onPress={handlePickImage} disabled={uploadingImage}>
            {uploadingImage ? (
              <ActivityIndicator color={colors.gold} />
            ) : (
              <>
                <Text style={styles.addImageIcon}>＋</Text>
                <Text style={styles.addImageText}>Ajouter</Text>
              </>
            )}
          </Pressable>
        </View>
        {!manualColors ? (
          <View style={{ marginBottom: spacing.sm }}>
            <View style={styles.sizeHeaderRow}>
              <Text style={styles.label}>Couleurs</Text>
              <Pressable onPress={() => setManualColors(true)} testID="colors-switch-manual">
                <Text style={styles.sizeSwitchLink}>Texte libre</Text>
              </Pressable>
            </View>
            <View style={styles.sizeChipsRow}>
              {STANDARD_COLORS.map((c) => {
                const current = colors_.split(',').map((s) => s.trim()).filter(Boolean);
                const active = current.includes(c);
                const swatch = colorSwatchHex(c);
                return (
                  <Pressable
                    key={c}
                    style={[styles.sizeChip, styles.colorChipAdmin, active && styles.sizeChipActive]}
                    onPress={() => {
                      const next = active ? current.filter((s) => s !== c) : [...current, c];
                      setColors(next.join(', '));
                    }}
                    testID={`color-chip-${c}`}
                  >
                    {swatch && <View style={[styles.colorDotAdmin, { backgroundColor: swatch }]} />}
                    <Text style={[styles.sizeChipText, active && styles.sizeChipTextActive]}>{c}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : (
          <View style={{ marginBottom: spacing.sm }}>
            <Field label="Couleurs (séparées par une virgule)" value={colors_} onChangeText={setColors} />
            <Pressable onPress={() => setManualColors(false)} testID="colors-switch-standard">
              <Text style={styles.sizeSwitchLink}>Revenir à la liste standard</Text>
            </Pressable>
          </View>
        )}
        {sizeGroups && !manualSizes ? (
          <View style={{ marginBottom: spacing.sm }}>
            <View style={styles.sizeHeaderRow}>
              <Text style={styles.label}>Tailles</Text>
              <Pressable onPress={() => setManualSizes(true)} testID="sizes-switch-manual">
                <Text style={styles.sizeSwitchLink}>Texte libre</Text>
              </Pressable>
            </View>
            {sizeGroups.map((group) => {
              const current = sizes.split(',').map((s) => s.trim()).filter(Boolean);
              return (
                <View key={group.label} style={{ marginBottom: spacing.xs }}>
                  {sizeGroups.length > 1 && <Text style={styles.sizeGroupLabel}>{group.label}</Text>}
                  <View style={styles.sizeChipsRow}>
                    {group.values.map((v) => {
                      const active = current.includes(v);
                      return (
                        <Pressable
                          key={v}
                          style={[styles.sizeChip, active && styles.sizeChipActive]}
                          onPress={() => {
                            const next = active ? current.filter((s) => s !== v) : [...current, v];
                            setSizes(next.join(', '));
                          }}
                          testID={`size-chip-${v}`}
                        >
                          <Text style={[styles.sizeChipText, active && styles.sizeChipTextActive]}>{v}</Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              );
            })}
          </View>
        ) : (
          <View style={{ marginBottom: spacing.sm }}>
            <Field label="Tailles (séparées par une virgule)" value={sizes} onChangeText={setSizes} />
            {sizeGroups && (
              <Pressable onPress={() => setManualSizes(false)} testID="sizes-switch-standard">
                <Text style={styles.sizeSwitchLink}>Revenir à la liste standard</Text>
              </Pressable>
            )}
          </View>
        )}

        <Text style={styles.label}>Catégorie</Text>
        {/* sous-catégories : on touche d'abord la catégorie principale, puis ses sous-catégories s'affichent en dessous */}
        <CategoryPicker
          categories={categories}
          value={categoryId || null}
          onChange={(id) => id && setCategoryId(id)}
          testIDPrefix="product-category"
          subNoneLabel={(main) => 'Aucune sous-catégorie'}
          subHint={(main) => `« Aucune » range l’article directement dans « ${main.name} ».`}
        />

        {partnerData && (
          <PartnerPicker
            partners={partnerData.partners}
            value={partnerId}
            note={partnerNote}
            onChange={(id) => {
              setPartnerId(id);
              if (!id) setPartnerNote('');
            }}
            onNoteChange={setPartnerNote}
            onManage={() => navigation.navigate('AdminPartners')}
          />
        )}

        <View style={styles.switchRow}>
          <Text style={styles.label}>Vente flash</Text>
          <Switch
            value={isFlashSale}
            onValueChange={setIsFlashSale}
            trackColor={{ true: colors.gold, false: colors.border }}
            thumbColor={colors.cream}
          />
        </View>

        <TextInput
          value={commissionRate}
          onChangeText={setCommissionRate}
          placeholder="Commission affilié % (optionnel, sinon taux de la catégorie/global)"
          placeholderTextColor={colors.creamFaint}
          keyboardType="numeric"
          style={styles.input}
        />

        <GoldButton
          label={isEditing ? 'Enregistrer les modifications' : 'Créer le produit'}
          onPress={handleSave}
          loading={saving}
          style={{ marginTop: spacing.lg }}
        />

        {isEditing && productId && (
          <View style={styles.reviewsSection}>
            <Text style={styles.label}>Avis clients (fictifs)</Text>
            <Text style={styles.reviewsHint}>
              Ajoutez des avis avec des noms différents pour donner confiance aux visiteurs. La note et le
              nombre d'avis affichés sur le produit se mettent à jour automatiquement.
            </Text>

            {reviews.map((r) => (
              <View key={r.id} style={styles.reviewRow}>
                <View style={{ flex: 1 }}>
                  <View style={styles.reviewRowHeader}>
                    <Text style={styles.reviewAuthor}>{r.author_name}</Text>
                    <StarRating rating={r.rating} size={11} />
                  </View>
                  <Text style={styles.reviewComment} numberOfLines={2}>{r.comment}</Text>
                </View>
                <Pressable onPress={() => handleDeleteReview(r.id)} hitSlop={8} style={styles.reviewDeleteBtn}>
                  <Text style={styles.reviewDeleteText}>✕</Text>
                </Pressable>
              </View>
            ))}

            <View style={styles.addReviewForm}>
              <Field label="Nom de l'auteur" value={reviewAuthor} onChangeText={setReviewAuthor} placeholder="Ex : Aïcha M." />
              <Text style={styles.label}>Note</Text>
              <View style={styles.starPickerRow}>
                {[1, 2, 3, 4, 5].map((s) => (
                  <Pressable key={s} onPress={() => setReviewRating(s)} hitSlop={6}>
                    <Text style={[styles.starPicker, s <= reviewRating && styles.starPickerActive]}>★</Text>
                  </Pressable>
                ))}
              </View>
              <Field label="Commentaire" value={reviewComment} onChangeText={setReviewComment} multiline />
              <GoldButton
                label="Ajouter l'avis"
                onPress={handleAddReview}
                loading={addingReview}
                variant="outline"
                style={{ marginTop: spacing.sm }}
              />
            </View>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

function Field({
  label,
  ...props
}: { label: string } & React.ComponentProps<typeof TextInput>) {
  return (
    <View style={{ marginBottom: spacing.sm }}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        placeholderTextColor={colors.creamFaint}
        style={[styles.input, props.multiline && { height: 80, textAlignVertical: 'top' }]}
        {...props}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, paddingBottom: 60 },
  label: { color: colors.creamMuted, fontFamily: fonts.bodyMedium, fontSize: 12, marginBottom: 6 },
  sizeHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sizeSwitchLink: { color: colors.gold, fontFamily: fonts.bodySemiBold, fontSize: 12, marginBottom: 6 },
  sizeGroupLabel: { color: colors.creamFaint, fontFamily: fonts.body, fontSize: 11, marginBottom: 4 },
  sizeChipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: spacing.xs },
  sizeChip: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: colors.panel,
  },
  sizeChipActive: { borderColor: colors.gold, backgroundColor: colors.gold },
  sizeChipText: { color: colors.cream, fontFamily: fonts.bodySemiBold, fontSize: 13 },
  sizeChipTextActive: { color: colors.background, fontFamily: fonts.bodyBold },
  colorChipAdmin: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  colorDotAdmin: { width: 13, height: 13, borderRadius: 7, borderWidth: 1, borderColor: colors.border },
  priceHint: { color: colors.creamFaint, fontFamily: fonts.body, fontSize: 11.5, lineHeight: 16, marginTop: -6, marginBottom: spacing.md },
  input: {
    backgroundColor: colors.panel,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: colors.cream,
    fontFamily: fonts.body,
    borderWidth: 1,
    borderColor: colors.border,
  },
  imagesRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: spacing.md },
  imageThumbWrap: { width: 84, height: 84, borderRadius: radius.md, overflow: 'hidden' },
  imageThumb: { width: '100%', height: '100%' },
  imageRemoveBtn: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.overlay,
    alignItems: 'center',
    justifyContent: 'center',
  },
  imageRemoveText: { color: colors.cream, fontSize: 11, fontFamily: fonts.bodyBold },
  addImageBtn: {
    width: 84,
    height: 84,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderStyle: 'dashed',
    backgroundColor: colors.panel,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addImageIcon: { color: colors.gold, fontSize: 20, fontFamily: fonts.bodyBold },
  addImageText: { color: colors.creamMuted, fontSize: 10, fontFamily: fonts.bodyMedium, marginTop: 2 },
  chipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: spacing.md },
  chip: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: colors.panel,
  },
  chipActive: { borderColor: colors.gold, backgroundColor: colors.panelAlt },
  chipText: { color: colors.creamMuted, fontFamily: fonts.bodyMedium, fontSize: 12 },
  chipTextActive: { color: colors.goldLight },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.md },
  reviewsSection: { marginTop: spacing.xl, paddingTop: spacing.lg, borderTopWidth: 1, borderTopColor: colors.border },
  reviewsHint: { color: colors.creamFaint, fontFamily: fonts.body, fontSize: 11.5, lineHeight: 16, marginBottom: spacing.md },
  reviewRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: colors.panel,
    borderRadius: radius.sm,
    padding: spacing.sm,
    marginBottom: spacing.sm,
  },
  reviewRowHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 2 },
  reviewAuthor: { color: colors.cream, fontFamily: fonts.bodySemiBold, fontSize: 13 },
  reviewComment: { color: colors.creamMuted, fontFamily: fonts.body, fontSize: 12, lineHeight: 16 },
  reviewDeleteBtn: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.red,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reviewDeleteText: { color: '#ffffff', fontSize: 11, fontFamily: fonts.bodyBold },
  addReviewForm: {
    backgroundColor: colors.panelAlt,
    borderRadius: radius.md,
    padding: spacing.md,
    marginTop: spacing.sm,
  },
  starPickerRow: { flexDirection: 'row', gap: 6, marginBottom: spacing.sm },
  starPicker: { fontSize: 26, color: colors.creamFaint },
  starPickerActive: { color: colors.gold },
});
